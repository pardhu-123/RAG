from rest_framework import serializers
from .models import Collection, Document, Chunk


class ChunkSerializer(serializers.ModelSerializer):
    class Meta:
        model = Chunk
        fields = ("id", "page_number", "chunk_index", "text")


class DocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Document
        fields = (
            "id", "filename", "file_size", "mime_type",
            "page_count", "status", "error_msg", "created_at",
        )
        read_only_fields = ("status", "error_msg", "page_count", "mime_type")


class DocumentUploadSerializer(serializers.ModelSerializer):
    class Meta:
        model = Document
        fields = ("file",)

    def validate_file(self, value):
        allowed_types = ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"]
        max_size = 20 * 1024 * 1024   # 20 MB

        if value.size > max_size:
            raise serializers.ValidationError("File too large. Max 20 MB.")

        # Check MIME using python-magic for accuracy
        try:
            import magic
            mime = magic.from_buffer(value.read(2048), mime=True)
            value.seek(0)
            if mime not in allowed_types:
                raise serializers.ValidationError(f"Unsupported file type: {mime}. Only PDF and DOCX allowed.")
            self._mime_type = mime
        except ImportError:
            # fallback to content_type header
            self._mime_type = value.content_type

        return value


class CollectionSerializer(serializers.ModelSerializer):
    document_count = serializers.SerializerMethodField()

    class Meta:
        model = Collection
        fields = (
            "id", "name", "description", "is_public",
            "share_token", "document_count", "created_at",
        )
        read_only_fields = ("share_token",)

    def get_document_count(self, obj):
        return obj.documents.count()


class CollectionDetailSerializer(CollectionSerializer):
    documents = DocumentSerializer(many=True, read_only=True)

    class Meta(CollectionSerializer.Meta):
        fields = CollectionSerializer.Meta.fields + ("documents",)
