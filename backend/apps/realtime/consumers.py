"""
consumers.py
------------
CollectionConsumer: WebSocket connection scoped to a single Collection.

Angular connects to: ws://localhost:8000/ws/collections/<id>/
The user must be authenticated (JWT cookie checked in middleware).

Events pushed to Angular:
  {
    "type":        "document_update",
    "document_id": 42,
    "status":      "processing" | "ready" | "failed",
    "progress":    0-100,
    "message":     "Embeddings generated"
  }
"""
import json
import logging
from channels.generic.websocket import AsyncWebsocketConsumer

logger = logging.getLogger(__name__)


class CollectionConsumer(AsyncWebsocketConsumer):

    async def connect(self):
        user = self.scope.get("user")

        # Reject unauthenticated connections
        if not user or not user.is_authenticated:
            await self.close(code=4001)
            return

        self.collection_id = self.scope["url_route"]["kwargs"]["collection_id"]
        self.group_name    = f"collection_{self.collection_id}"

        # Verify the user owns this collection
        if not await self._user_owns_collection(user, self.collection_id):
            await self.close(code=4003)
            return

        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()
        logger.info(f"WS connected: user={user.id} collection={self.collection_id}")

    async def disconnect(self, close_code):
        if hasattr(self, "group_name"):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

    # ── Receive message from Angular (not needed for now, but wired up) ──
    async def receive(self, text_data):
        pass

    # ── Called by channel layer when Celery task sends group_send ────────
    async def document_update(self, event):
        await self.send(text_data=json.dumps({
            "type":        "document_update",
            "document_id": event["document_id"],
            "status":      event["status"],
            "progress":    event["progress"],
            "message":     event.get("message", ""),
        }))

    @staticmethod
    async def _user_owns_collection(user, collection_id: int) -> bool:
        from channels.db import database_sync_to_async
        from apps.documents.models import Collection

        @database_sync_to_async
        def check():
            return Collection.objects.filter(pk=collection_id, owner=user).exists()

        return await check()
