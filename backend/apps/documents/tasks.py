"""
tasks.py
--------
Celery task: process_document(document_id)

Pipeline:
  1. Download / open the file
  2. Parse → raw text per page
  3. Chunk → overlapping text chunks
  4. Embed → vector per chunk
  5. Upsert → Qdrant vector store
  6. Save Chunk records to Django DB
  7. Notify Angular via WebSocket (Channels group_send)
  8. Mark Document as READY (or FAILED on error)
"""
import logging
from celery import shared_task
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer

logger = logging.getLogger(__name__)


@shared_task(bind=True, max_retries=3, default_retry_delay=10)
def process_document(self, document_id: int):
    from .models import Document, Chunk
    from .services import parser, chunker, embedder, vector_store

    doc = Document.objects.select_related("collection").get(pk=document_id)

    try:
        # ── Step 1: Mark as processing ──────────────────────────────
        doc.status = Document.Status.PROCESSING
        doc.save(update_fields=["status"])
        _notify(doc, "processing", progress=0)

        # ── Step 2: Parse ────────────────────────────────────────────
        file_path = doc.file.path   # works for local storage
        # For S3/R2: download to /tmp first
        if not hasattr(doc.file, 'path'):
            file_path = _download_to_tmp(doc)

        pages = parser.parse_file(file_path)
        doc.page_count = len(pages)
        doc.save(update_fields=["page_count"])
        _notify(doc, "processing", progress=20, message="Parsed document")

        # ── Step 3: Chunk ────────────────────────────────────────────
        chunks = chunker.chunk_pages(pages)
        _notify(doc, "processing", progress=40, message=f"Created {len(chunks)} chunks")

        # ── Step 4: Embed ────────────────────────────────────────────
        texts = [c["text"] for c in chunks]
        vectors = embedder.embed_texts(texts)
        _notify(doc, "processing", progress=70, message="Embeddings generated")

        # ── Step 5: Ensure Qdrant collection exists ──────────────────
        collection_id = doc.collection_id
        vector_store.ensure_collection(collection_id)

        # ── Step 6: Upsert to Qdrant ─────────────────────────────────
        chunks_with_vectors = [
            {
                **c,
                "vector":      vectors[i],
                "document_id": doc.id,
                "filename":    doc.filename,
            }
            for i, c in enumerate(chunks)
        ]
        qdrant_ids = vector_store.upsert_chunks(collection_id, chunks_with_vectors)
        _notify(doc, "processing", progress=85, message="Stored in vector DB")

        # ── Step 7: Save Chunk records to DB ─────────────────────────
        Chunk.objects.filter(document=doc).delete()   # clean any previous run
        Chunk.objects.bulk_create([
            Chunk(
                document=doc,
                qdrant_id=qdrant_ids[i],
                page_number=c["page"],
                chunk_index=c["chunk_index"],
                text=c["text"],
            )
            for i, c in enumerate(chunks)
        ])

        # ── Step 8: Mark READY ───────────────────────────────────────
        doc.status = Document.Status.READY
        doc.save(update_fields=["status"])
        _notify(doc, "ready", progress=100, message="Document ready!")
        logger.info(f"Document {doc.id} processed successfully — {len(chunks)} chunks")

    except Exception as exc:
        logger.exception(f"Failed to process document {document_id}: {exc}")
        doc.status = Document.Status.FAILED
        doc.error_msg = str(exc)
        doc.save(update_fields=["status", "error_msg"])
        _notify(doc, "failed", progress=0, message=str(exc))
        raise self.retry(exc=exc)


def _notify(doc, status: str, progress: int, message: str = ""):
    """Push WebSocket event to the collection's channel group."""
    channel_layer = get_channel_layer()
    group_name = f"collection_{doc.collection_id}"
    async_to_sync(channel_layer.group_send)(
        group_name,
        {
            "type":        "document_update",
            "document_id": doc.id,
            "status":      status,
            "progress":    progress,
            "message":     message,
        },
    )


def _download_to_tmp(doc) -> str:
    """Download file from S3/R2 to /tmp for processing."""
    import tempfile, os
    suffix = os.path.splitext(doc.filename)[1]
    tmp = tempfile.NamedTemporaryFile(delete=False, suffix=suffix)
    with doc.file.open("rb") as f:
        tmp.write(f.read())
    tmp.close()
    return tmp.name
