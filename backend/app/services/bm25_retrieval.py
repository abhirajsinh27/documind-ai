
import re
from rank_bm25 import BM25Okapi


def tokenize_text(text: str) -> list[str]:
    """
    Convert text into lowercase word tokens.
    """
    return re.findall(r"\b\w+\b", text.lower())


def retrieve_bm25_chunks(chunks: list[dict], query: str, top_k: int = 5):
    """
    Retrieve relevant chunks using BM25 keyword search.
    """

    if not chunks:
        return []

    tokenized_chunks = [
        tokenize_text(chunk["text"])
        for chunk in chunks
    ]

    tokenized_query = tokenize_text(query)

    if not tokenized_query:
        return []

    # Build the BM25 search model.
    bm25 = BM25Okapi(tokenized_chunks)

    # Calculate relevance scores for every chunk.
    scores = bm25.get_scores(tokenized_query)

    # Sort chunk positions by highest score.
    ranked_indices = sorted(
        range(len(scores)),
        key=lambda index: scores[index],
        reverse=True
    )

    results = []

    for index in ranked_indices[:top_k]:
        if scores[index] <= 0:
            continue

        results.append({
            **chunks[index],
            "bm25_score": float(scores[index])
        })

    return results
