
from app.services.rag_service import answer_workspace_question


def search_workspace_documents(
    db,
    workspace_id: int,
    question: str,
    conversation_history: list[dict] | None = None
):
    result = answer_workspace_question(
        db=db,
        workspace_id=workspace_id,
        question=question,
        conversation_history=conversation_history
    )

    return {
        "answer": result["answer"],
        "sources": result["sources"]
    }
