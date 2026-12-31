import os
import unittest
from types import SimpleNamespace
from unittest.mock import patch

os.environ.setdefault("GEMINI_API_KEY", "test-key")
os.environ.setdefault("DATABASE_URL", "sqlite:///./test.db")
os.environ.setdefault("ACCESS_TOKEN_EXPIRE_MINUTES", "30")
os.environ.setdefault("SECRET_KEY", "test-secret")

from app.services.document_insights_service import _parse_document_insights
from app.services.gemini_service import (
    GeminiResponseError,
    generate_document_insights,
)


class DocumentInsightsTests(unittest.TestCase):
    def test_parse_valid_insights(self):
        response = (
            '{"summary":"A summary","key_topics":["Topic"],'
            '"key_information":["A fact"]}'
        )

        self.assertEqual(
            _parse_document_insights(response),
            {
                "summary": "A summary",
                "key_topics": ["Topic"],
                "key_information": ["A fact"],
            },
        )

    def test_reject_invalid_or_incomplete_insights(self):
        for response in (
            "```json\n{}\n```",
            '{"summary":"A summary","key_topics":"not a list",'
            '"key_information":[]}',
        ):
            with self.subTest(response=response):
                with self.assertRaises(GeminiResponseError):
                    _parse_document_insights(response)

    @patch("app.services.gemini_service.client.models.generate_content")
    def test_request_enforces_json_response_schema(self, generate_content):
        generate_content.return_value = SimpleNamespace(
            text='{"summary":"A summary","key_topics":[],"key_information":[]}'
        )

        generate_document_insights("Document text")

        config = generate_content.call_args.kwargs["config"]
        self.assertEqual(config.response_mime_type, "application/json")
        self.assertEqual(
            config.response_schema["required"],
            ["summary", "key_topics", "key_information"],
        )


if __name__ == "__main__":
    unittest.main()
