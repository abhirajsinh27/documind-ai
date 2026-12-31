
from pathlib import Path
import traceback

from fastapi import APIRouter, Depends, HTTPException, UploadFile, status , Response
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool
from google.genai.errors import APIError

from app.api.dependencies import get_current_user
from app.db.database import get_db
from app.models.models import User, Workspace, Document
from app.schemas.schemas import (DocumentResponse, AllDocumentsResponse , DocumentInsightsResponse)
from app.services.storage import save_uploaded_pdf
from app.services.document_service import process_document
from app.services.document_insights_service import get_document_insights 
from app.services.gemini_service import GeminiResponseError


router = APIRouter()


@router.post(
    "/workspaces/{workspace_id}/upload",
    response_model=DocumentResponse,
    status_code=status.HTTP_201_CREATED
)
async def upload_document(
    workspace_id: int,
    file: UploadFile,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # 1. Verify workspace ownership
    workspace = db.query(Workspace).filter(
        Workspace.id == workspace_id,
        Workspace.owner_id == current_user.id
    ).first()

    if not workspace:
        raise HTTPException(
            status_code=404,
            detail="Workspace not found."
        )

    # 2. Save PDF permanently
    saved_file = await save_uploaded_pdf(file)

    # 3. Create document record in PostgreSQL
    document = Document(
        filename=saved_file["filename"],
        file_path=saved_file["file_path"],
        file_size=saved_file["file_size"],
        workspace_id=workspace.id,
        status="processing"
    )

    try:
        db.add(document)
        db.commit()
        db.refresh(document)

    except Exception:
        db.rollback()
        Path(saved_file["file_path"]).unlink(missing_ok=True)
        raise

    index_path = None

    try:
        # 4. Extract, chunk, embed and create FAISS index
        result = await run_in_threadpool(
            process_document,
            document
        )
        index_path = result["index_path"]

        # 5. Update document metadata
        document.page_count = result["page_count"]
        document.chunk_count = result["chunk_count"]
        document.index_path = result["index_path"]
        document.status = "completed"

        db.commit()
        db.refresh(document)

        return document

    except Exception as exc:
        db.rollback()

        # Clean up files if processing fails
        Path(saved_file["file_path"]).unlink(missing_ok=True)

        if index_path:
            Path(index_path).unlink(missing_ok=True)
            Path(index_path).with_suffix(".json").unlink(missing_ok=True)

        document.status = "failed"
        db.commit()

        raise HTTPException(
            status_code=500,
            detail="Document processing failed. Please try again."
        ) from exc


@router.get(
    "/",
    response_model=list[AllDocumentsResponse]
)
def get_all_documents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    documents = (
        db.query(
            Document,
            Workspace.name.label("workspace_name")
        )
        .join(Workspace, Document.workspace_id == Workspace.id)
        .filter(Workspace.owner_id == current_user.id)
        .order_by(Document.created_at.desc())
        .all()
    )

    return [
        {
            **document.__dict__,
            "workspace_name": workspace_name
        }
        for document, workspace_name in documents
    ]


@router.get(
    "/workspaces/{workspace_id}",
    response_model=list[DocumentResponse]
)
def get_workspace_documents(
    workspace_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    workspace = db.query(Workspace).filter(
        Workspace.id == workspace_id,
        Workspace.owner_id == current_user.id
    ).first()

    if not workspace:
        raise HTTPException(
            status_code=404,
            detail="Workspace not found."
        )

    return db.query(Document).filter(
        Document.workspace_id == workspace_id
    ).all()


@router.delete(
    "/workspaces/{workspace_id}/{document_id}",
    status_code=status.HTTP_204_NO_CONTENT
)
def delete_document(
    workspace_id: int,
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # 1. Verify workspace ownership
    workspace = db.query(Workspace).filter(
        Workspace.id == workspace_id,
        Workspace.owner_id == current_user.id
    ).first()

    if not workspace:
        raise HTTPException(
            status_code=404,
            detail="Workspace not found."
        )

    # 2. Find document inside this workspace
    document = db.query(Document).filter(
        Document.id == document_id,
        Document.workspace_id == workspace_id
    ).first()

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Document not found."
        )

    # 3. Prevent deletion while processing
    if document.status == "processing":
        raise HTTPException(
            status_code=409,
            detail="Cannot delete a document while it is processing."
        )

    # 4. Save file paths before deleting the database record
    pdf_path = Path(document.file_path) if document.file_path else None
    index_path = Path(document.index_path) if document.index_path else None

    # 5. Delete database record
    try:
        db.delete(document)
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to delete document."
        )

    # 6. Remove stored PDF
    if pdf_path:
        pdf_path.unlink(missing_ok=True)

    # 7. Remove FAISS index and metadata JSON
    if index_path:
        index_path.unlink(missing_ok=True)
        index_path.with_suffix(".json").unlink(missing_ok=True)

    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/notifications")
def get_document_notifications(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    documents = (
        db.query(Document, Workspace.name.label("workspace_name"))
        .join(Workspace, Document.workspace_id == Workspace.id)
        .filter(Workspace.owner_id == current_user.id)
        .order_by(Document.created_at.desc())
        .limit(10)
        .all()
    )

    notifications = []

    for document, workspace_name in documents:
        if document.status == "completed":
            title = "Document processed successfully"
            message = f"{document.filename} is ready in {workspace_name}."
            notification_type = "success"

        elif document.status == "failed":
            title = "Document processing failed"
            message = f"{document.filename} could not be processed."
            notification_type = "error"

        else:
            title = "Document is processing"
            message = f"{document.filename} is being processed."
            notification_type = "info"

        notifications.append({
            "id": document.id,
            "title": title,
            "message": message,
            "type": notification_type,
            "created_at": document.created_at
        })

    return notifications


@router.get(
    "/{document_id}/insights",
    response_model=DocumentInsightsResponse
)
async def generate_document_insights_endpoint(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # 1. Find the document and verify ownership.
    document = (
        db.query(Document)
        .join(Workspace, Document.workspace_id == Workspace.id)
        .filter(
            Document.id == document_id,
            Workspace.owner_id == current_user.id
        )
        .first()
    )

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Document not found."
        )

    # 2. Ensure document processing is completed.
    if document.status != "completed":
        raise HTTPException(
            status_code=409,
            detail="Document is not ready for insights."
        )

    # 3. Generate insights.
    try:
        insights = await run_in_threadpool(
            get_document_insights,
            document,
            db
        )
        return insights

    except GeminiResponseError as exc:
        raise HTTPException(
            status_code=502,
            detail="The AI service returned an invalid insights response."
        ) from exc

    except APIError as exc:
        status_code = 503 if exc.code in {429, 500, 502, 503, 504} else 502
        detail = (
            "The AI service is temporarily unavailable."
            if status_code == 503
            else "The AI service request failed."
        )
        raise HTTPException(
            status_code=status_code,
            detail=detail
        ) from exc

    except ValueError as exc:
        raise HTTPException(
            status_code=422,
            detail=str(exc)
        ) from exc

    except Exception as exc:
        print("DOCUMENT INSIGHTS ERROR:", repr(exc))
        traceback.print_exc()

        raise HTTPException(
            status_code=500,
            detail="Unable to generate document insights."
        ) from exc