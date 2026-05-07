from .base import *  # noqa

DEBUG = True

# Use local filesystem storage in dev
DEFAULT_FILE_STORAGE = "django.core.files.storage.FileSystemStorage"
MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"
