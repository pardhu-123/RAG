"""
vector_store.py
---------------
Abstracts all Qdrant operations:
  - ensure_collection  → create collection if not exists
  - upsert_chunks      → store embedded chunks
  - search             → find top-k similar chunks for a query
  - delete_document    → remove all chunks for a document

Collection naming: one Qdrant collection per Django Collection (folder).
  e.g. "ragqa_collection_42"
"""

import uuid
import logging
from typing import List, Dict, Any
from django.conf import settings

logger = logging.getLogger(__name__)

VECTOR_SIZE = getattr(settings, "EMBEDDING_DIMENSION", 384)
PREFIX = getattr(settings, "QDRANT_COLLECTION_PREFIX", "ragqa")


def _client():
    """Lazy Qdrant client — created per call (stateless in Celery)."""
    from qdrant_client import QdrantClient

    url = str(getattr(settings, "QDRANT_URL", "http://localhost:6333")).strip()
    api_key = str(getattr(settings, "QDRANT_API_KEY", "")).strip()

    if not api_key:
        api_key = None

    return QdrantClient(url=url, api_key=api_key or None, timeout=30)


def collection_name(django_collection_id: int) -> str:
    return f"{PREFIX}_col_{django_collection_id}"


def ensure_collection(collection_id: int) -> None:
    """Create the Qdrant collection if it doesn't already exist."""
    from qdrant_client.models import Distance, VectorParams

    client = _client()
    name = collection_name(collection_id)

    existing = [c.name for c in client.get_collections().collections]
    if name not in existing:
        client.create_collection(
            collection_name=name,
            vectors_config=VectorParams(size=VECTOR_SIZE, distance=Distance.COSINE),
        )
        logger.info(f"Created Qdrant collection: {name}")


def upsert_chunks(collection_id: int, chunks: List[Dict]) -> List[str]:
    """
    Store embedded chunks in Qdrant.

    chunks: [
        {
            "chunk_index": int,
            "page":        int,
            "text":        str,
            "vector":      List[float],
            "document_id": int,
            "filename":    str,
        }
    ]

    Returns list of qdrant_ids (one per chunk).
    """
    from qdrant_client.models import PointStruct

    client = _client()
    name = collection_name(collection_id)
    points = []
    ids = []

    for chunk in chunks:
        point_id = str(uuid.uuid4())
        ids.append(point_id)
        points.append(
            PointStruct(
                id=point_id,
                vector=chunk["vector"],
                payload={
                    "document_id": chunk["document_id"],
                    "filename": chunk["filename"],
                    "page": chunk["page"],
                    "chunk_index": chunk["chunk_index"],
                    "text": chunk["text"],
                },
            )
        )

    # Batch upsert
    client.upsert(collection_name=name, points=points, wait=True)
    logger.info(f"Upserted {len(points)} chunks to {name}")
    return ids


def search(
    collection_id: int, query_vector: List[float], top_k: int = 5
) -> List[Dict[str, Any]]:
    """
    Find the top-k most similar chunks.
    Returns: [{"score": float, "document_id": int, "filename": str, "page": int, "text": str}, ...]
    """
    client = _client()
    name = collection_name(collection_id)

    results = client.search(
        collection_name=name,
        query_vector=query_vector,
        limit=top_k,
        with_payload=True,
    )

    return [
        {
            "score": r.score,
            "document_id": r.payload["document_id"],
            "filename": r.payload["filename"],
            "page": r.payload["page"],
            "chunk_index": r.payload["chunk_index"],
            "text": r.payload["text"],
        }
        for r in results
    ]


def delete_document_chunks(collection_id: int, document_id: int) -> None:
    """Remove all Qdrant points belonging to a specific document."""
    from qdrant_client.models import Filter, FieldCondition, MatchValue

    client = _client()
    name = collection_name(collection_id)

    try:
        existing = [c.name for c in client.get_collections().collections]

        if name not in existing:
            logger.warning(f"Qdrant collection does not exist: {name}")
            return

        client.delete(
            collection_name=name,
            points_selector=Filter(
                must=[
                    FieldCondition(
                        key="document_id", match=MatchValue(value=document_id)
                    )
                ]
            ),
        )

        logger.info(f"Deleted chunks for document {document_id} from {name}")

    except Exception as e:
        logger.error(f"Failed deleting chunks from Qdrant: {e}")


def delete_collection(collection_id: int) -> None:
    """Drop the entire Qdrant collection (called when a Collection is deleted)."""
    client = _client()
    name = collection_name(collection_id)
    client.delete_collection(collection_name=name)
    logger.info(f"Deleted Qdrant collection: {name}")
