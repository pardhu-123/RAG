"""
parser.py
---------
Extracts text from PDF and DOCX files, returning a list of:
    [{"page": int, "text": str}, ...]

Supports:
  - PDF  via PyMuPDF (fitz) — best text extraction available
  - DOCX via python-docx   — paragraph-based, treated as single page
"""

from pathlib import Path
from typing import List, Dict
import logging

logger = logging.getLogger(__name__)


def parse_file(file_path: str) -> List[Dict]:
    """
    Auto-detect file type and extract text per page.
    Returns: [{"page": 1, "text": "..."}, ...]
    """
    path = Path(file_path)
    suffix = path.suffix.lower()

    if suffix == ".pdf":
        return _parse_pdf(file_path)
    elif suffix in (".docx", ".doc"):
        return _parse_docx(file_path)
    else:
        raise ValueError(f"Unsupported file type: {suffix}")


def _parse_pdf(file_path: str) -> List[Dict]:
    import fitz  # PyMuPDF
    import easyocr
    from PIL import Image
    import numpy as np

    pages = []
    doc = fitz.open(file_path)

    # OCR reader (English + Telugu + Hindi)
    reader = easyocr.Reader(["te", "en"])

    for page_num, page in enumerate(doc, start=1):

        # Try normal text extraction first
        text = page.get_text("text").strip()

        # If no text found → use OCR
        if not text:

            logger.warning(f"No text found on page {page_num}, using OCR...")

            pix = page.get_pixmap(dpi=100)

            img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)

            img_np = np.array(img)

            results = reader.readtext(img_np, paragraph=True, detail=0)

            text = " ".join([r[1] for r in results]).strip()

        if text:
            pages.append({"page": page_num, "text": text})

    doc.close()

    logger.info(f"PDF parsed: {file_path} — {len(pages)} pages with text")

    return pages


def _parse_docx(file_path: str) -> List[Dict]:
    from docx import Document

    doc = Document(file_path)
    full_text = "\n".join(p.text for p in doc.paragraphs if p.text.strip())

    if not full_text:
        return []

    # DOCX doesn't have native pages — split on form-feed chars if present,
    # otherwise treat the whole document as one "page"
    raw_pages = full_text.split("\f")
    pages = [
        {"page": i + 1, "text": t.strip()} for i, t in enumerate(raw_pages) if t.strip()
    ]

    logger.info(f"DOCX parsed: {file_path} — {len(pages)} section(s)")
    return pages
