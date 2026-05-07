from django.urls import path
from .views import ChatSessionListView, ChatSessionDetailView, AskView

urlpatterns = [
    path("collections/<int:collection_pk>/sessions/", ChatSessionListView.as_view()),
    path("collections/<int:collection_pk>/ask/",      AskView.as_view()),
    path("sessions/<int:pk>/",                        ChatSessionDetailView.as_view()),
]
