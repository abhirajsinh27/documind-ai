
from app.agents.tools.document_search import (
    search_workspace_documents
)


def research_agent_node(state: dict) -> dict:

    conversation_history = list(
        state.get("conversation_history", [])
    )

    previous_outputs = state.get("agent_outputs", [])

    # Make earlier agent findings available to the RAG service.
    if previous_outputs:
        previous_context = "\n\n".join(
            f"{output['agent']}: {output['answer']}"
            for output in previous_outputs
        )

        conversation_history.append({
            "role": "assistant",
            "content": (
                "Findings from previously executed specialist agents:\n"
                + previous_context
            )
        })

    result = search_workspace_documents(
        db=state["db"],
        workspace_id=state["workspace_id"],
        question=state["question"],
        conversation_history=conversation_history
    )

    return {
        "answer": result["answer"],
        "sources": result["sources"],
        "retrieved_chunks": result["sources"],
        "execution_steps": [
            *state.get("execution_steps", []),
            "Research Agent started document research.",
            "Loaded relevant conversation history.",
            "Considered previous specialist agent findings.",
            "Research Agent searched workspace documents.",
            "Research Agent generated an evidence-based answer."
        ],
        "error": None
    }
