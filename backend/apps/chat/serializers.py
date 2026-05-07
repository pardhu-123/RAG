from rest_framework import serializers
from .models import ChatSession, Message


class MessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = Message
        fields = ("id", "role", "content", "sources", "created_at")


class ChatSessionSerializer(serializers.ModelSerializer):
    message_count = serializers.SerializerMethodField()
    last_message  = serializers.SerializerMethodField()

    class Meta:
        model = ChatSession
        fields = ("id", "title", "message_count", "last_message", "created_at", "updated_at")

    def get_message_count(self, obj):
        return obj.messages.count()

    def get_last_message(self, obj):
        last = obj.messages.last()
        return last.content[:100] if last else None


class ChatSessionDetailSerializer(ChatSessionSerializer):
    messages = MessageSerializer(many=True, read_only=True)

    class Meta(ChatSessionSerializer.Meta):
        fields = ChatSessionSerializer.Meta.fields + ("messages",)


class AskQuestionSerializer(serializers.Serializer):
    question   = serializers.CharField(max_length=2000)
    session_id = serializers.IntegerField(required=False, allow_null=True)
