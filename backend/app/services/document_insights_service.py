
import json
from datetime import datetime, timezone
from typing import TypedDict

from app.services.document_processing.pdf_processor import extract_pdf_text
from app.services.gemini_service import GeminiResponseError, generate_document_insights


class DocumentInsights(TypedDict):
    summary: str
    key_topics: list[str]
    key_information: list[str]


def _parse_document_insights(response: str) -> DocumentInsights:
    try:
        insights = json.loads(response)
    except json.JSONDecodeError as exc:
        raise GeminiResponseError(
            "Gemini returned invalid JSON for document insights."
        ) from exc

    if not isinstance(insights, dict):
        raise GeminiResponseError("Gemini returned an invalid insights structure.")

    summary = insights.get("summary")
    key_topics = insights.get("key_topics")
    key_information = insights.get("key_information")
    if (
        not isinstance(summary, str)
        or not isinstance(key_topics, list)
        or not all(isinstance(topic, str) for topic in key_topics)
        or not isinstance(key_information, list)
        or not all(isinstance(item, str) for item in key_information)
    ):
        raise GeminiResponseError("Gemini returned an invalid insights structure.")

    return {
        "summary": summary,
        "key_topics": key_topics,
        "key_information": key_information,
    }


def get_document_insights(document, db) -> DocumentInsights:
    # Return saved insights if they already exist.
    if document.insights_generated_at:
        return {
            "summary": document.summary,
            "key_topics": document.key_topics,
            "key_information": document.key_information,
        }

    # Extract text from the PDF.
    extracted_pages = extract_pdf_text(document.file_path)

    if not extracted_pages:
        raise ValueError("No readable text found in the document.")

    document_text = "\n".join(
        page["text"] for page in extracted_pages
    )

    # Generate insights using Gemini.
    insights_response = generate_document_insights(document_text)
    insights = _parse_document_insights(insights_response)

    # Save insights in PostgreSQL.
    document.summary = insights["summary"]
    document.key_topics = insights["key_topics"]
    document.key_information = insights["key_information"]
    document.insights_generated_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(document)

    return insights
