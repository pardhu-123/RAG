import uuid
from django.db import models
from django.contrib.auth import get_user_model

User = get_user_model()


class Collection(models.Model):
    """A named group of documents. One user can have many collections."""
    owner       = models.ForeignKey(User, on_delete=models.CASCADE, related_name="collections")
    name        = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    share_token = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    is_public   = models.BooleanField(default=False)
    created_at  = models.DateTimeField(auto_now_add=True)
    updated_at  = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.name} ({self.owner.email})"


class Document(models.Model):
    class Status(models.TextChoices):
        PENDING    = "pending",    "Pending"
        PROCESSING = "processing", "Processing"
        READY      = "ready",      "Ready"
        FAILED     = "failed",     "Failed"

    collection = models.ForeignKey(Collection, on_delete=models.CASCADE, related_name="documents")
    file       = models.FileField(upload_to="documents/%Y/%m/")
    filename   = models.CharField(max_length=255)
    file_size  = models.PositiveIntegerField(default=0)        # bytes
    mime_type  = models.CharField(max_length=100, blank=True)
    page_count = models.IntegerField(null=True, blank=True)
    status     = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    error_msg  = models.TextField(blank=True)                  # store error if FAILED
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.filename


class Chunk(models.Model):
    """A text chunk extracted from a document, stored here for source citation."""
    document    = models.ForeignKey(Document, on_delete=models.CASCADE, related_name="chunks")
    qdrant_id   = models.CharField(max_length=100)   # UUID stored in Qdrant
    page_number = models.IntegerField()
    chunk_index = models.IntegerField()              # order within the document
    text        = models.TextField()

    class Meta:
        ordering = ["chunk_index"]
        unique_together = ("document", "chunk_index")

    def __str__(self):
        return f"{self.document.filename} | chunk {self.chunk_index} | page {self.page_number}"
