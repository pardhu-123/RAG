from django.contrib import admin
from .models import Collection, Document, Chunk


@admin.register(Collection)
class CollectionAdmin(admin.ModelAdmin):
    list_display = ("name", "owner", "is_public", "created_at")
    list_filter  = ("is_public",)
    search_fields = ("name", "owner__email")


@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
    list_display = ("filename", "collection", "status", "page_count", "created_at")
    list_filter  = ("status",)
    search_fields = ("filename",)


@admin.register(Chunk)
class ChunkAdmin(admin.ModelAdmin):
    list_display = ("document", "chunk_index", "page_number")
    raw_id_fields = ("document",)
