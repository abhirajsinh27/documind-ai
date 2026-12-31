
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.api.dependencies import get_current_user
from app.db.database import get_db
from app.models.models import (
    User,
    Workspace,
    Document,
    Conversation,
)


router = APIRouter()


@router.get("/")
def get_dashboard_data(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # 1. Count total workspaces
    total_workspaces = db.query(
        func.count(Workspace.id)
    ).filter(
        Workspace.owner_id == current_user.id
    ).scalar() or 0

    # 2. Count total documents
    total_documents = db.query(
        func.count(Document.id)
    ).join(
        Workspace,
        Document.workspace_id == Workspace.id
    ).filter(
        Workspace.owner_id == current_user.id
    ).scalar() or 0

    # 3. Count total conversations
    total_conversations = db.query(
        func.count(Conversation.id)
    ).join(
        Workspace,
        Conversation.workspace_id == Workspace.id
    ).filter(
        Workspace.owner_id == current_user.id
    ).scalar() or 0

    # 4. Calculate processed pages
    total_processed_pages = db.query(
        func.coalesce(func.sum(Document.page_count), 0)
    ).join(
        Workspace,
        Document.workspace_id == Workspace.id
    ).filter(
        Workspace.owner_id == current_user.id,
        Document.status == "completed"
    ).scalar()

    # 5. Get recent documents
    recent_documents = db.query(
        Document,
        Workspace.name.label("workspace_name")
    ).join(
        Workspace,
        Document.workspace_id == Workspace.id
    ).filter(
        Workspace.owner_id == current_user.id
    ).order_by(
        Document.created_at.desc()
    ).limit(5).all()

    documents_data = [
        {
            "id": document.id,
            "filename": document.filename,
            "workspace_name": workspace_name,
            "status": document.status,
            "page_count": document.page_count,
            "created_at": document.created_at
        }
        for document, workspace_name in recent_documents
    ]

    # 6. Get recent conversations
    recent_conversations = db.query(
        Conversation,
        Workspace.name.label("workspace_name")
    ).join(
        Workspace,
        Conversation.workspace_id == Workspace.id
    ).filter(
        Workspace.owner_id == current_user.id
    ).order_by(
        Conversation.updated_at.desc()
    ).limit(5).all()

    conversations_data = [
        {
            "id": conversation.id,
            "title": conversation.title,
            "workspace_name": workspace_name,
            "updated_at": conversation.updated_at
        }
        for conversation, workspace_name in recent_conversations
    ]

    return {
        "statistics": {
            "total_workspaces": total_workspaces,
            "total_documents": total_documents,
            "total_conversations": total_conversations,
            "total_processed_pages": total_processed_pages
        },
        "recent_documents": documents_data,
        "recent_conversations": conversations_data
    }
