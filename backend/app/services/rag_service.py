
from app.services.retrieval_service import retrieve_workspace_reranked
from app.services.gemini_service import generate_answer


def answer_workspace_question(
    db,
    workspace_id: int,
    question: str,
    conversation_history: list[dict] | None = None
):
    """
    Complete RAG pipeline:
    Retrieval -> Reranking -> Answer generation.
    """

    retrieved_chunks = retrieve_workspace_reranked(
        db=db,
        workspace_id=workspace_id,
        query=question,
        top_k=5
    )

    answer = generate_answer(
        query=question,
        retrieved_chunks=retrieved_chunks,
        conversation_history=conversation_history
    )

    return {
        "answer": answer,
        "sources": retrieved_chunks
    }
