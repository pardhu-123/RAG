"""
llm.py
------
Builds the RAG prompt with retrieved context and calls Groq (free LLM API).

Changes from v1:
  - Accepts optional `document_context` (list of {filename, page_count}) so
    the LLM always knows what documents are in the collection, even when
    chunk retrieval finds nothing.
  - Better system prompt that allows the LLM to use document_context to
    answer meta-questions (counts, filenames, etc.).
"""

import logging
from typing import List, Dict, Tuple, Optional
from django.conf import settings

logger = logging.getLogger(__name__)


def generate_answer(
    question: str,
    chunks: List[Dict],
    document_context: Optional[List[Dict]] = None,
    chat_history: Optional[List[Dict]] = None,
) -> Tuple[str, List[Dict]]:
    """
    Call Groq LLM with RAG prompt.

    Args:
        question:         The user's question.
        chunks:           Retrieved chunks from Qdrant (may be empty).
        document_context: List of {filename, page_count} from DB.
        chat_history:     Previous messages in this session
                          [{"role": "user"|"assistant", "content": "..."}]

    Returns:
        answer  (str)        — the LLM's answer
        sources (List[Dict]) — the chunk sources used (for saving to DB)
    """
    context_block, sources = _build_context(chunks)
    doc_list_block = _build_doc_list(document_context or [])
    system_prompt = _build_system_prompt(doc_list_block)
    user_prompt = _build_user_prompt(question, context_block)
    raw_answer = _call_groq(system_prompt, user_prompt, chat_history or [])
    answer = raw_answer.strip()

    return answer, sources


def _build_doc_list(documents: List[Dict]) -> str:
    """Build a simple list of available documents for the LLM to reference."""
    if not documents:
        return "No documents available."

    lines = []
    for i, doc in enumerate(documents, start=1):
        page_info = f", {doc['page_count']} pages" if doc.get("page_count") else ""
        lines.append(f"  {i}. {doc['filename']}{page_info}")

    return "\n".join(lines)


def _build_context(chunks: List[Dict]) -> Tuple[str, List[Dict]]:
    """Format chunks into a numbered context block with citation labels."""
    if not chunks:
        return "", []

    lines = []
    sources = []

    for i, chunk in enumerate(chunks, start=1):
        label = f"[{i}] Source: {chunk['filename']}, Page {chunk['page']}"
        lines.append(f"{label}\n{chunk['text']}")
        sources.append(
            {
                "citation_number": i,
                "document_id": chunk["document_id"],
                "filename": chunk["filename"],
                "page": chunk["page"],
                "chunk_index": chunk["chunk_index"],
                "text": chunk["text"],
                "score": round(chunk["score"], 4),
            }
        )

    return "\n\n---\n\n".join(lines), sources


def _build_system_prompt(doc_list: str) -> str:
    return f"""You are a helpful document assistant. The user has uploaded documents into a collection.

DOCUMENTS IN THIS COLLECTION:
{doc_list}

RULES:
- Use the document excerpts in the user message to answer content questions. Cite sources using [N] notation.
- For meta-questions (how many documents, what files, list documents), answer using the document list above.
- You have access to the conversation history — use it to understand follow-up questions like "what are they?", "tell me more", "explain the first one", etc.
- If excerpts don't contain enough detail, say so and suggest rephrasing.
- Never fabricate information not present in the excerpts or document list."""


def _build_user_prompt(question: str, context: str) -> str:
    context_section = (
        f"RELEVANT DOCUMENT EXCERPTS:\n{context}"
        if context
        else "RELEVANT DOCUMENT EXCERPTS:\n(No specific excerpts matched this question.)"
    )
    return f"{context_section}\n\nQUESTION: {question}\n\nANSWER:"


def _call_groq(system_prompt: str, user_prompt: str, chat_history: List[Dict]) -> str:
    from groq import Groq

    api_key = getattr(settings, "GROQ_API_KEY", None)
    model = getattr(settings, "GROQ_MODEL", "llama-3.1-8b-instant")

    if not api_key:
        raise ValueError("GROQ_API_KEY is not set in settings.")

    client = Groq(api_key=api_key)

    # Build message list: system + history + current question
    messages = [{"role": "system", "content": system_prompt}]

    # Inject previous turns so the LLM understands follow-up questions
    for msg in chat_history:
        messages.append({"role": msg["role"], "content": msg["content"]})

    # Current question (with RAG context embedded)
    messages.append({"role": "user", "content": user_prompt})

    response = client.chat.completions.create(
        model=model,
        messages=messages,
        max_tokens=1024,
        temperature=0.1,
    )

    return response.choices[0].message.content
