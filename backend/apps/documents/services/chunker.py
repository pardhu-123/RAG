"""
chunker.py
----------
Splits page text into overlapping chunks for embedding.

Strategy: character-level splitting (not token-level — avoids tokenizer dependency).
  - chunk_size    = ~500 words worth of chars (~2500 chars)
  - chunk_overlap = ~50 words worth of chars (~250 chars)

Each chunk carries its source page number for citation.
"""
from typing import List, Dict
from django.conf import settings


# Approximate char counts (1 word ≈ 5 chars)
CHUNK_SIZE    = getattr(settings, "RAG_CHUNK_SIZE", 500) * 5      # 2500 chars
CHUNK_OVERLAP = getattr(settings, "RAG_CHUNK_OVERLAP", 50) * 5    # 250 chars


def chunk_pages(pages: List[Dict]) -> List[Dict]:
    """
    Input:  [{"page": 1, "text": "..."}, ...]
    Output: [{"page": 1, "chunk_index": 0, "text": "..."}, ...]
    """
    chunks = []
    chunk_index = 0

    for page_data in pages:
        page_num = page_data["page"]
        text = page_data["text"]
        page_chunks = _split_text(text)

        for chunk_text in page_chunks:
            chunks.append({
                "page":        page_num,
                "chunk_index": chunk_index,
                "text":        chunk_text,
            })
            chunk_index += 1

    return chunks


def _split_text(text: str) -> List[str]:
    """Sliding window character split with sentence-boundary awareness."""
    if len(text) <= CHUNK_SIZE:
        return [text]

    chunks = []
    start = 0

    while start < len(text):
        end = start + CHUNK_SIZE

        if end >= len(text):
            chunks.append(text[start:].strip())
            break

        # Try to break at sentence boundary (. ! ?) within last 20% of chunk
        boundary = _find_sentence_boundary(text, end, int(CHUNK_SIZE * 0.2))
        if boundary:
            end = boundary

        chunk = text[start:end].strip()
        if chunk:
            chunks.append(chunk)

        # Move forward, keeping overlap
        start = end - CHUNK_OVERLAP

    return chunks


def _find_sentence_boundary(text: str, pos: int, search_window: int) -> int:
    """Search backwards from `pos` for a sentence-ending punctuation."""
    search_start = max(0, pos - search_window)
    segment = text[search_start:pos]

    for punct in (".", "!", "?", "\n"):
        idx = segment.rfind(punct)
        if idx != -1:
            return search_start + idx + 1  # include the punctuation

    return 0  # no boundary found — caller uses raw end
