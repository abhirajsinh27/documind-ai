
from app.models.models import Document
from app.services.retrieval_service import retrieve_document_chunks
from app.services.gemini_service import client
from app.services.memory_service import format_conversation_history
from app.agents.agent_context import format_previous_agent_outputs


def compare_workspace_documents(
    db,
    workspace_id: int,
    question: str,
    conversation_history: list[dict] | None = None,
    previous_agent_outputs: list[dict] | None = None
):
    """
    Retrieve evidence from multiple documents,
    compare it and consider previous agent findings.
    """

    documents = db.query(Document).filter(
        Document.workspace_id == workspace_id,
        Document.status == "completed"
    ).all()

    if len(documents) < 2:
        return {
            "answer": (
                "Document comparison requires at least two "
                "completed documents in this workspace. "
                "Please upload another document."
            ),
            "sources": []
        }

    all_chunks = []
    document_evidence = []

    for document in documents:
        try:
            chunks = retrieve_document_chunks(
                document=document,
                query=question,
                top_k=3
            )

            if not chunks:
                continue

            all_chunks.extend(chunks)

            evidence = "\n".join(
                [
                    f"Page {chunk['page']}: {chunk['text']}"
                    for chunk in chunks
                ]
            )

            document_evidence.append(
                f"""
DOCUMENT: {document.filename}

RELEVANT CONTENT:
{evidence}
"""
            )

        except (FileNotFoundError, ValueError):
            continue

    if len(document_evidence) < 2:
        return {
            "answer": (
                "I could not retrieve relevant content from at "
                "least two documents. Please check the uploaded "
                "documents and try another comparison question."
            ),
            "sources": all_chunks
        }

    context = "\n\n".join(document_evidence)

    history_context = format_conversation_history(
        conversation_history or []
    )

    previous_context = format_previous_agent_outputs(
        previous_agent_outputs
    )

    prompt = f"""
You are the Document Comparison Agent of DocuMind AI.

PREVIOUS CONVERSATION:
{history_context}

FINDINGS FROM PREVIOUS SPECIALIST AGENTS:
{previous_context}

CURRENT USER REQUEST:
{question}

DOCUMENT EVIDENCE:
{context}

INSTRUCTIONS:

1. Compare documents using the provided document evidence.
2. Consider previous agent findings as additional context.
3. Identify important similarities.
4. Identify important differences.
5. Highlight conflicting information, if any.
6. Mention information found in one document
   but missing from the others.
7. Mention document names and page numbers.
8. Never invent facts or missing information.
9. If previous findings conflict with document evidence,
   prioritize the actual document evidence and explain the conflict.
10. Do not assume missing information means contradiction.
11. Use conversation history only to understand follow-up requests.

RESPONSE FORMAT:

## Comparison Overview

## Similarities

## Key Differences

## Conflicting Information

## Missing Information

## Final Conclusion

Only include findings supported by the available evidence.
"""

    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt
    )

    if not response.text:
        raise ValueError(
            "Gemini returned an empty comparison response."
        )

    return {
        "answer": response.text,
        "sources": all_chunks
    }


def comparison_agent_node(state: dict) -> dict:

    result = compare_workspace_documents(
        db=state["db"],
        workspace_id=state["workspace_id"],
        question=state["question"],
        conversation_history=state.get(
            "conversation_history", []
        ),
        previous_agent_outputs=state.get(
            "agent_outputs", []
        )
    )

    return {
        "answer": result["answer"],
        "sources": result["sources"],
        "retrieved_chunks": result["sources"],
        "execution_steps": [
            *state.get("execution_steps", []),
            "Document Comparison Agent started.",
            "Loaded relevant conversation history.",
            "Considered previous specialist agent findings.",
            "Retrieved evidence from multiple documents.",
            "Compared similarities and differences.",
            "Generated a comparison report using Gemini."
        ],
        "error": None
    }
