
from pathlib import Path
from uuid import uuid4

from fastapi import UploadFile, HTTPException


# Base storage directory
BASE_DIR = Path(__file__).resolve().parents[2]  # Adjusted to point to the backend directory

STORAGE_DIR = BASE_DIR / "storage"
DOCUMENTS_DIR = STORAGE_DIR / "documents"
VECTOR_INDEXES_DIR = STORAGE_DIR / "vector_indexes"


# Create storage directories if they don't exist
DOCUMENTS_DIR.mkdir(parents=True, exist_ok=True)
VECTOR_INDEXES_DIR.mkdir(parents=True, exist_ok=True)


async def save_uploaded_pdf(file: UploadFile):
    """
    Save an uploaded PDF permanently on disk.
    """

    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are allowed."
        )

    document_id = uuid4().hex
    file_path = DOCUMENTS_DIR / f"{document_id}.pdf"

    try:
        content = await file.read()

        if not content:
            raise HTTPException(
                status_code=400,
                detail="Uploaded PDF is empty."
            )

        with open(file_path, "wb") as pdf_file:
            pdf_file.write(content)

        return {
            "document_id": document_id,
            "filename": file.filename,
            "file_path": str(file_path),
            "file_size": len(content)
        }

    except Exception:
        if file_path.exists():
            file_path.unlink()
        raise
