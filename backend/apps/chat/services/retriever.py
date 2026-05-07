"""
retriever.py
------------
Given a user question and a collection ID:
  1. Embed the question
  2. Query Qdrant for top-k similar chunks
  3. Return chunks with source metadata for citation
"""

import logging
from typing import List, Dict
from django.conf import settings
from apps.documents.services import embedder, vector_store

logger = logging.getLogger(__name__)

# Lowered from 0.25 → 0.15
# all-MiniLM-L6-v2 scores general questions lower than domain-specific ones.
# 0.15 still filters out completely irrelevant noise while keeping useful chunks.
MIN_SCORE = 0.15


def retrieve(collection_id: int, question: str, top_k: int = None) -> List[Dict]:
    """
    Returns top-k chunks relevant to `question` from the given collection.

    Each result: {
        "score":       float,
        "document_id": int,
        "filename":    str,
        "page":        int,
        "chunk_index": int,
        "text":        str,
    }
    """
    if top_k is None:
        top_k = getattr(settings, "RAG_TOP_K", 5)

    query_vector = embedder.embed_query(question)
    results = vector_store.search(collection_id, query_vector, top_k=top_k)

    logger.debug(
        f"[Retriever] collection={collection_id} question='{question[:60]}' "
        f"raw_results={len(results)} scores={[round(r['score'],3) for r in results]}"
    )

    # Filter low-relevance results
    filtered = [r for r in results if r["score"] >= MIN_SCORE]

    logger.debug(
        f"[Retriever] after filter (>={MIN_SCORE}): {len(filtered)} chunks kept"
    )

    return filtered
