from django.urls import re_path
from .consumers import CollectionConsumer

websocket_urlpatterns = [
    re_path(r"^ws/collections/(?P<collection_id>\d+)/$", CollectionConsumer.as_asgi()),
]
