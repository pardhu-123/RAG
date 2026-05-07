from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404

from apps.documents.models import Collection, Document
from .models import ChatSession, Message
from .serializers import (
    ChatSessionSerializer,
    ChatSessionDetailSerializer,
    MessageSerializer,
    AskQuestionSerializer,
)
from .services.retriever import retrieve
from .services.llm import generate_answer

# ─── Keyword sets for meta-question detection ─────────────────────────────────
_META_KEYWORDS = {
    "how many",
    "how many doc",
    "how many file",
    "how many pdf",
    "list doc",
    "list file",
    "list pdf",
    "what doc",
    "what file",
    "what pdf",
    "show doc",
    "show file",
    "which doc",
    "which file",
    "what are the doc",
    "what are the file",
    "tell me the doc",
    "tell me about the doc",
    "number of doc",
    "count of doc",
    "files uploaded",
    "docs uploaded",
    "documents uploaded",
    "documents in this",
    "files in this",
    "pdfs in this",
}


def _is_meta_question(question: str) -> bool:
    """
    Detect questions that are about the collection itself
    (counts, filenames, what's uploaded) rather than document content.
    These should be answered from the Django DB, not from Qdrant chunks.
    """
    q = question.lower().strip()
    return any(kw in q for kw in _META_KEYWORDS)


def _get_document_context(collection: Collection) -> list:
    """Fetch ready documents as a simple list for the LLM prompt."""
    docs = Document.objects.filter(collection=collection, status="ready").values(
        "id", "filename", "page_count"
    )
    return list(docs)


def _get_chat_history(session: ChatSession, limit: int = 6) -> list:
    """
    Fetch the last N messages from the session (excluding the one just saved).
    Returns [{"role": "user"|"assistant", "content": "..."}, ...]
    Limit to 6 messages (3 exchanges) to stay within token budget.
    """
    messages = Message.objects.filter(session=session).order_by("-created_at")[:limit]
    # Reverse so oldest is first (chronological order for the LLM)
    return [{"role": m.role, "content": m.content} for m in reversed(messages)]


# ─── Collection Sessions ──────────────────────────────────────────────────────


class ChatSessionListView(generics.ListAPIView):
    serializer_class = ChatSessionSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        collection = get_object_or_404(
            Collection, pk=self.kwargs["collection_pk"], owner=self.request.user
        )
        return collection.sessions.filter(user=self.request.user)


class ChatSessionDetailView(generics.RetrieveDestroyAPIView):
    serializer_class = ChatSessionDetailSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return ChatSession.objects.filter(
            user=self.request.user,
            collection__owner=self.request.user,
        )


# ─── Main Ask Endpoint ────────────────────────────────────────────────────────


class AskView(APIView):
    """
    POST /api/chat/collections/<collection_pk>/ask/

    Body: { "question": "...", "session_id": null | int }

    Flow:
      1. Validate collection belongs to user and has READY documents
      2. Get or create a ChatSession
      3. Save the user's question as a Message
      4. [NEW] Get document list from DB (always passed to LLM)
      5. [NEW] If meta-question → skip Qdrant, answer from doc list
         Else → retrieve top-k chunks from Qdrant
      6. Call LLM with chunks + document context
      7. Save assistant reply with sources
      8. Return full response
    """

    permission_classes = [IsAuthenticated]

    def post(self, request, collection_pk):
        collection = get_object_or_404(Collection, pk=collection_pk, owner=request.user)

        # Must have at least one ready document
        if not collection.documents.filter(status="ready").exists():
            return Response(
                {
                    "detail": "No ready documents in this collection. Please wait for processing to complete."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = AskQuestionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        question = serializer.validated_data["question"]
        session_id = serializer.validated_data.get("session_id")

        # ── Get or create session ────────────────────────────────────
        if session_id:
            session = get_object_or_404(
                ChatSession, pk=session_id, user=request.user, collection=collection
            )
        else:
            title = question[:80] + ("..." if len(question) > 80 else "")
            session = ChatSession.objects.create(
                collection=collection,
                user=request.user,
                title=title,
            )

        # ── Save user message ────────────────────────────────────────
        Message.objects.create(
            session=session, role=Message.Role.USER, content=question
        )

        # ── Always fetch document list from DB ────────────────────────
        document_context = _get_document_context(collection)

        # ── Fetch conversation history from this session ──────────────
        # Excludes the message we just saved (the current question),
        # so history = all prior exchanges in this session.
        chat_history = _get_chat_history(session, limit=6)
        # Remove the last entry which is the question we just saved
        if (
            chat_history
            and chat_history[-1]["role"] == "user"
            and chat_history[-1]["content"] == question
        ):
            chat_history = chat_history[:-1]

        # ── Decide: meta-question or content question? ────────────────
        if _is_meta_question(question):
            chunks = []
        else:
            chunks = retrieve(collection.id, question)

        # ── LLM: generate answer with chunks + doc list + history ─────
        answer, sources = generate_answer(
            question=question,
            chunks=chunks,
            document_context=document_context,
            chat_history=chat_history,
        )

        # ── Save assistant message ────────────────────────────────────
        assistant_msg = Message.objects.create(
            session=session,
            role=Message.Role.ASSISTANT,
            content=answer,
            sources=sources,
        )

        return Response(
            {
                "session_id": session.id,
                "message": MessageSerializer(assistant_msg).data,
            }
        )
