import os
from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from django.shortcuts import get_object_or_404

from .models import Collection, Document
from .serializers import (
    CollectionSerializer, CollectionDetailSerializer,
    DocumentSerializer, DocumentUploadSerializer,
)
from .services import vector_store
from .tasks import process_document


# ─── Collections ─────────────────────────────────────────────────────────────

class CollectionListCreateView(generics.ListCreateAPIView):
    serializer_class = CollectionSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Collection.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class CollectionDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = CollectionDetailSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Collection.objects.filter(owner=self.request.user)

    def perform_destroy(self, instance):
        # Clean up Qdrant collection too
        vector_store.delete_collection(instance.id)
        instance.delete()


class PublicCollectionView(APIView):
    """Read-only shared collection view — no auth required."""
    permission_classes = [AllowAny]

    def get(self, request, share_token):
        collection = get_object_or_404(Collection, share_token=share_token, is_public=True)
        return Response(CollectionDetailSerializer(collection).data)


# ─── Documents ───────────────────────────────────────────────────────────────

class DocumentListView(generics.ListAPIView):
    serializer_class = DocumentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        collection = get_object_or_404(
            Collection,
            pk=self.kwargs["collection_pk"],
            owner=self.request.user,
        )
        return collection.documents.all()


class DocumentUploadView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, collection_pk):
        collection = get_object_or_404(
            Collection, pk=collection_pk, owner=request.user
        )

        serializer = DocumentUploadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        uploaded_file = request.FILES["file"]
        doc = Document.objects.create(
            collection=collection,
            file=uploaded_file,
            filename=uploaded_file.name,
            file_size=uploaded_file.size,
            mime_type=getattr(serializer, "_mime_type", uploaded_file.content_type),
        )

        # Fire background processing task
        process_document.delay(doc.id)

        return Response(DocumentSerializer(doc).data, status=status.HTTP_202_ACCEPTED)


class DocumentDeleteView(generics.DestroyAPIView):
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Document.objects.filter(collection__owner=self.request.user)

    def perform_destroy(self, instance):
        # Remove from Qdrant first
        vector_store.delete_document_chunks(instance.collection_id, instance.id)
        # Delete file from storage
        if instance.file:
            instance.file.delete(save=False)
        instance.delete()
