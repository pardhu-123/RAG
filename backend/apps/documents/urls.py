from django.urls import path
from .views import (
    CollectionListCreateView, CollectionDetailView, PublicCollectionView,
    DocumentListView, DocumentUploadView, DocumentDeleteView,
)

urlpatterns = [
    # Collections
    path("collections/",                     CollectionListCreateView.as_view()),
    path("collections/<int:pk>/",            CollectionDetailView.as_view()),
    path("collections/share/<uuid:share_token>/", PublicCollectionView.as_view()),

    # Documents inside a collection
    path("collections/<int:collection_pk>/documents/",          DocumentListView.as_view()),
    path("collections/<int:collection_pk>/documents/upload/",   DocumentUploadView.as_view()),
    path("documents/<int:pk>/",                                  DocumentDeleteView.as_view()),
]
