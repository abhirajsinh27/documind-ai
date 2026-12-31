
import json

from app.models.models import Document
from app.services.retrieval_service import retrieve_document_chunks
from app.services.gemini_service import client
from app.services.memory_service import format_conversation_history
from app.agents.agent_context import format_previous_agent_outputs


def extract_workspace_information(
    db,
    workspace_id: int,
    question: str,
    conversation_history: list[dict] | None = None,
    previous_agent_outputs: list[dict] | None = None
):
    """
    Extract structured information from workspace documents
    using document evidence and previous agent findings.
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
    document_evidence = []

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

            document_evidence.append(
                f"""
DOCUMENT: {document.filename}

CONTENT:
{evidence}
"""
            )

        except (FileNotFoundError, ValueError):
            continue

    if not document_evidence:
        return {
            "answer": (
                "I could not retrieve relevant information "
                "from the uploaded documents."
            ),
            "sources": []
        }

    context = "\n\n".join(document_evidence)

    history_context = format_conversation_history(
        conversation_history or []
    )

    previous_context = format_previous_agent_outputs(
        previous_agent_outputs
    )

    prompt = f"""
You are the Document Extraction Agent of DocuMind AI.

PREVIOUS CONVERSATION:
{history_context}

FINDINGS FROM PREVIOUS SPECIALIST AGENTS:
{previous_context}

CURRENT USER REQUEST:
{question}

DOCUMENT EVIDENCE:
{context}

Extract the requested information using the evidence.

You may use previous agent findings to identify relevant
information, but verify extracted facts against the document
evidence whenever possible.

Return ONLY valid JSON with this structure:

{{
    "summary": "Short explanation of extracted information",
    "entities": [
        {{
            "name": "Extracted name or entity",
            "type": "Person, Organization, or Other",
            "document": "Source filename",
            "page": 1
        }}
    ],
    "dates": [
        {{
            "value": "Extracted date",
            "description": "What the date represents",
            "document": "Source filename",
            "page": 1
        }}
    ],
    "amounts": [
        {{
            "value": "Extracted amount",
            "description": "What the amount represents",
            "document": "Source filename",
            "page": 1
        }}
    ],
    "key_facts": [
        {{
            "fact": "Extracted fact",
            "document": "Source filename",
            "page": 1
        }}
    ],
    "tasks": [
        {{
            "task": "Extracted responsibility or action",
            "deadline": null,
            "document": "Source filename",
            "page": 1
        }}
    ]
}}

IMPORTANT:

- Do not invent information.
- Use empty arrays when information is unavailable.
- Use null when a field is missing.
- Preserve the original meaning.
- Include source document names and page numbers.
- Use conversation history only to understand follow-up requests.
- Return valid JSON only.
"""

    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt
    )

    if not response.text:
        raise ValueError(
            "Gemini returned an empty extraction response."
        )

    raw_answer = response.text.strip()

    if raw_answer.startswith("```"):
        raw_answer = raw_answer.split("\n", 1)[1]
        raw_answer = raw_answer.rsplit("```", 1)[0].strip()

    extracted_data = json.loads(raw_answer)

    return {
        "answer": json.dumps(
            extracted_data,
            ensure_ascii=False,
            indent=2
        ),
        "sources": all_chunks
    }


def extraction_agent_node(state: dict) -> dict:

    result = extract_workspace_information(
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
            "Extraction Agent started.",
            "Loaded relevant conversation history.",
            "Considered previous specialist agent findings.",
            "Retrieved relevant document information.",
            "Extracted structured entities, dates, amounts and facts.",
            "Generated structured JSON output."
        ],
        "error": None
    }
