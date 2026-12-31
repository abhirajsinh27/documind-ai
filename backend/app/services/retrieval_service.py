
from pathlib import Path
from app.models.models import Document
from app.services.bm25_retrieval import retrieve_bm25_chunks
from app.services.reranker import rerank_chunks


from app.services.document_processing.embeddings import generate_embeddings
from app.services.document_processing.vector_store import VectorStore


def retrieve_document_chunks(document, query: str, top_k: int = 5):
    if not document.index_path:
        raise ValueError("Document does not have a saved vector index.")

    index_path = Path(document.index_path)

    if not index_path.exists():
        raise FileNotFoundError("Document vector index not found.")

    vector_store = VectorStore.load(str(index_path))
    query_embedding = generate_embeddings([query])

    results = vector_store.search(
        query_embedding[0],
        top_k=top_k
    )

    return [
        {
            "document_id": document.id,
            "filename": document.filename,
            "page": result["chunk"]["page"],
            "chunk_id": result["chunk"]["chunk_id"],
            "text": result["chunk"]["text"],
            "score": result["score"]
        }
        for result in results
    ]


def retrieve_workspace_chunks(db, workspace_id: int, query: str, top_k: int = 5):
    

    documents = db.query(Document).filter(
        Document.workspace_id == workspace_id,
        Document.status == "completed"
    ).all()

    if not documents:
        return []

    all_results = []

    for document in documents:
        try:
            results = retrieve_document_chunks(
                document=document,
                query=query,
                top_k=top_k
            )
            all_results.extend(results)

        except (FileNotFoundError, ValueError):
            continue

    # Sort results by similarity score, highest first.
    all_results.sort(
        key=lambda item: item["score"],
        reverse=True
    )

    return all_results[:top_k]

def retrieve_workspace_bm25(db, workspace_id: int, query: str, top_k: int = 5):
    from app.models.models import Document

    documents = db.query(Document).filter(
        Document.workspace_id == workspace_id,
        Document.status == "completed"
    ).all()

    all_chunks = []

    for document in documents:
        if not document.index_path:
            continue

        index_path = Path(document.index_path)

        if not index_path.exists():
            continue

        vector_store = VectorStore.load(str(index_path))

        for chunk in vector_store.chunks:
            all_chunks.append({
                "document_id": document.id,
                "filename": document.filename,
                "page": chunk["page"],
                "chunk_id": chunk["chunk_id"],
                "text": chunk["text"]
            })

    return retrieve_bm25_chunks(
        chunks=all_chunks,
        query=query,
        top_k=top_k
    )
    

def retrieve_workspace_hybrid(
    db,
    workspace_id: int,
    query: str,
    top_k: int = 5
):
    # Get results from semantic search.
    semantic_results = retrieve_workspace_chunks(
        db=db,
        workspace_id=workspace_id,
        query=query,
        top_k=top_k
    )

    # Get results from BM25 keyword search.
    keyword_results = retrieve_workspace_bm25(
        db=db,
        workspace_id=workspace_id,
        query=query,
        top_k=top_k
    )

    # Store combined rankings.
    fused_results = {}

    rrf_constant = 60

    # Combine semantic rankings.
    for rank, result in enumerate(semantic_results, start=1):
        key = (result["document_id"], result["chunk_id"])

        if key not in fused_results:
            fused_results[key] = {
                **result,
                "semantic_score": result["score"],
                "bm25_score": None,
                "fused_score": 0.0
            }

        fused_results[key]["fused_score"] += (
            1 / (rrf_constant + rank)
        )

    # Combine BM25 rankings.
    for rank, result in enumerate(keyword_results, start=1):
        key = (result["document_id"], result["chunk_id"])

        if key not in fused_results:
            fused_results[key] = {
                **result,
                "semantic_score": None,
                "bm25_score": result["bm25_score"],
                "fused_score": 0.0
            }
        else:
            fused_results[key]["bm25_score"] = result["bm25_score"]

        fused_results[key]["fused_score"] += (
            1 / (rrf_constant + rank)
        )

    # Return the highest-ranked combined results.
    ranked_results = sorted(
        fused_results.values(),
        key=lambda item: item["fused_score"],
        reverse=True
    )

    return ranked_results[:top_k]


def retrieve_workspace_reranked(
    db,
    workspace_id: int,
    query: str,
    top_k: int = 5
):
    # Retrieve a larger candidate set using hybrid search.
    candidate_chunks = retrieve_workspace_hybrid(
        db=db,
        workspace_id=workspace_id,
        query=query,
        top_k=20
    )

    # Rerank candidates using the cross-encoder.
    reranked_chunks = rerank_chunks(
        query=query,
        chunks=candidate_chunks,
        top_k=top_k
    )

    return reranked_chunks
