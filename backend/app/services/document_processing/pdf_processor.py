
from pathlib import Path

from pypdf import PdfReader
from fastapi import HTTPException

def extract_pdf_text(file_path: str):
    """
    Extract text from a PDF saved on disk.
    Each extracted page retains its original page number.
    """

    path = Path(file_path)

    if not path.exists():
        raise FileNotFoundError(f"PDF not found: {path.name}")

    try:
        reader = PdfReader(str(path))
        extracted_pages = []

        for page_number, page in enumerate(reader.pages, start=1):
            text = page.extract_text()

            if text and text.strip():
                extracted_pages.append({
                    "page": page_number,
                    "text": text.strip()
                })

        if not extracted_pages:
            raise HTTPException(
                status_code=400,
                detail="No readable text found in this PDF."
            )

        return extracted_pages

    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail="Unable to read the uploaded PDF."
        ) from exc