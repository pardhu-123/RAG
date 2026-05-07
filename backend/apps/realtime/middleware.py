"""
middleware.py
-------------
Authenticates WebSocket connections using the JWT access cookie.
The cookie is sent automatically by the browser on the WS handshake request.
"""
from urllib.parse import parse_qs
from channels.middleware import BaseMiddleware
from channels.db import database_sync_to_async
from django.contrib.auth.models import AnonymousUser
from django.conf import settings


@database_sync_to_async
def get_user_from_token(raw_token: str):
    from rest_framework_simplejwt.tokens import AccessToken
    from rest_framework_simplejwt.exceptions import TokenError
    from django.contrib.auth import get_user_model

    User = get_user_model()
    try:
        token = AccessToken(raw_token)
        return User.objects.get(id=token["user_id"])
    except (TokenError, User.DoesNotExist):
        return AnonymousUser()


class JWTAuthMiddleware(BaseMiddleware):
    async def __call__(self, scope, receive, send):
        # Extract cookie from WS handshake headers
        headers = dict(scope.get("headers", []))
        raw_cookies = headers.get(b"cookie", b"").decode()
        cookies = _parse_cookies(raw_cookies)

        token_name = getattr(settings, "JWT_COOKIE_NAME", "access_token")
        raw_token  = cookies.get(token_name)

        if raw_token:
            scope["user"] = await get_user_from_token(raw_token)
        else:
            scope["user"] = AnonymousUser()

        return await super().__call__(scope, receive, send)


def _parse_cookies(raw: str) -> dict:
    """Parse 'key=value; key2=value2' cookie string into a dict."""
    cookies = {}
    for part in raw.split(";"):
        part = part.strip()
        if "=" in part:
            key, _, value = part.partition("=")
            cookies[key.strip()] = value.strip()
    return cookies
