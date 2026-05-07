from django.db import models
from django.contrib.auth import get_user_model
from apps.documents.models import Collection

User = get_user_model()


class ChatSession(models.Model):
    """One chat conversation per user per collection."""
    collection = models.ForeignKey(Collection, on_delete=models.CASCADE, related_name="sessions")
    user       = models.ForeignKey(User, on_delete=models.CASCADE, related_name="sessions")
    title      = models.CharField(max_length=255, blank=True)   # auto-set from first question
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self):
        return f"Session {self.id} — {self.collection.name}"


class Message(models.Model):
    class Role(models.TextChoices):
        USER      = "user",      "User"
        ASSISTANT = "assistant", "Assistant"

    session    = models.ForeignKey(ChatSession, on_delete=models.CASCADE, related_name="messages")
    role       = models.CharField(max_length=10, choices=Role.choices)
    content    = models.TextField()
    # sources: [{document_id, filename, page, chunk_index, text, score}]
    sources    = models.JSONField(default=list)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]
