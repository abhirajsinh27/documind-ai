
from app.models.models import Document
from app.services.retrieval_service import retrieve_document_chunks
from app.services.gemini_service import client
from app.services.memory_service import format_conversation_history
from app.agents.agent_context import format_previous_agent_outputs


def generate_workspace_report(
    db,
    workspace_id: int,
    question: str,
    conversation_history: list[dict] | None = None,
    previous_agent_outputs: list[dict] | None = None
):
    """
    Generate a structured report using workspace documents
    and findings from previous specialist agents.
    """

    documents = db.query(Document).filter(
        Document.workspace_id == workspace_id,
        Document.status == "completed"
    ).all()

    if not documents:
        return {
            "answer": "No completed documents are available.",
            "sources": []
        }

    all_chunks = []
    document_sections = []

    for document in documents:
        try:
            chunks = retrieve_document_chunks(
                document=document,
                query=question,
                top_k=5
            )

            if not chunks:
                continue

            all_chunks.extend(chunks)

            evidence = "\n\n".join(
                [
                    f"Page {chunk['page']}: {chunk['text']}"
                    for chunk in chunks
                ]
            )

            document_sections.append(
                f"""
DOCUMENT: {document.filename}

EVIDENCE:
{evidence}
"""
            )

        except (FileNotFoundError, ValueError):
            continue

    if not document_sections:
        return {
            "answer": (
                "Unable to retrieve relevant information "
                "from the uploaded documents."
            ),
            "sources": []
        }

    context = "\n\n".join(document_sections)

    history_context = format_conversation_history(
        conversation_history or []
    )

    previous_context = format_previous_agent_outputs(
        previous_agent_outputs
    )

    prompt = f"""
You are the Report Generation Agent of DocuMind AI.

PREVIOUS CONVERSATION:
{history_context}

FINDINGS FROM PREVIOUS SPECIALIST AGENTS:
{previous_context}

CURRENT USER REQUEST:
{question}

AVAILABLE DOCUMENTS:
{context}

REPORT GENERATION INSTRUCTIONS:

1. Understand the user's requested report.
2. Use only information supported by the available evidence
   and previous agent findings.
3. Use previous research, comparison and extraction findings
   to organize and enrich the report.
4. Verify important claims against document evidence whenever
   possible.
5. Organize information into meaningful sections.
6. Include important findings and explanations.
7. Mention relevant document names and page numbers.
8. Identify missing or insufficient information.
9. Do not invent statistics, facts or recommendations.
10. Clearly distinguish evidence from recommendations.
11. Avoid repeating the same information.
12. Identify conflicting findings instead of hiding them.
13. Use conversation history only to understand follow-up requests.

REPORT STRUCTURE:

# Report Title

## Executive Summary

## Background and Context

## Key Findings

## Detailed Analysis

## Important Risks and Considerations

## Recommendations

## Conclusion

## Sources

Adapt the sections to the user's request.

If a section has no supporting evidence, mention that
rather than inventing information.

Generate the complete report in Markdown.
"""

    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt
    )

    if not response.text:
        raise ValueError(
            "Gemini returned an empty report."
        )

    return {
        "answer": response.text,
        "sources": all_chunks
    }


def report_agent_node(state: dict) -> dict:

    result = generate_workspace_report(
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
            "Report Generation Agent started.",
            "Loaded relevant conversation history.",
            "Considered previous specialist agent findings.",
            "Retrieved relevant evidence from workspace documents.",
            "Organized evidence into report sections.",
            "Generated a structured report using Gemini."
        ],
        "error": None
    }
