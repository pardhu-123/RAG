"""
embedder.py
-----------
Generates embedding vectors using sentence-transformers (runs locally, free).
Model: all-MiniLM-L6-v2 — 384 dimensions, ~80MB download, very fast.

The model is loaded once as a module-level singleton so it's not
reloaded on every Celery task invocation within the same worker process.
"""
import logging
from typing import List
from django.conf import settings

logger = logging.getLogger(__name__)

_model = None


def _get_model():
    global _model
    if _model is None:
        from sentence_transformers import SentenceTransformer
        model_name = getattr(settings, "EMBEDDING_MODEL", "all-MiniLM-L6-v2")
        logger.info(f"Loading embedding model: {model_name}")
        _model = SentenceTransformer(model_name)
        logger.info("Embedding model loaded.")
    return _model


def embed_texts(texts: List[str]) -> List[List[float]]:
    """
    Embed a list of strings.
    Returns: list of float vectors, one per input text.
    """
    model = _get_model()
    embeddings = model.encode(texts, show_progress_bar=False, convert_to_numpy=True)
    return embeddings.tolist()


def embed_query(query: str) -> List[float]:
    """Embed a single query string."""
    return embed_texts([query])[0]
