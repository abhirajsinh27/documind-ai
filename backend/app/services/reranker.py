
from sentence_transformers import CrossEncoder


# Load the reranking model.
reranker_model = CrossEncoder(
    "cross-encoder/ms-marco-MiniLM-L-6-v2"
)


def rerank_chunks(query: str, chunks: list[dict], top_k: int = 5):
    """
    Rerank retrieved chunks using a cross-encoder model.
    """

    if not chunks:
        return []

    # Create query and document-text pairs.
    pairs = [
        (query, chunk["text"])
        for chunk in chunks
    ]

    # Calculate relevance scores.
    scores = reranker_model.predict(pairs)

    # Attach reranking scores to chunks.
    reranked_results = []

    for chunk, score in zip(chunks, scores):
        reranked_results.append({
            **chunk,
            "rerank_score": float(score)
        })

    # Sort by highest relevance score.
    reranked_results.sort(
        key=lambda item: item["rerank_score"],
        reverse=True
    )

    return reranked_results[:top_k]
