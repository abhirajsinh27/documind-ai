
import json
from pathlib import Path

import faiss
import numpy as np

class VectorStore:

    def __init__(self):
        self.index = None
        self.chunks = []

    def add_documents(self, chunks, embeddings):
        """Create a FAISS index from document embeddings."""

        if not chunks or len(embeddings) == 0:
            raise ValueError("No chunks or embeddings provided.")

        embeddings = np.asarray(embeddings, dtype="float32")

        if embeddings.ndim != 2:
            raise ValueError("Embeddings must be a 2D array.")

        if len(chunks) != len(embeddings):
            raise ValueError("Chunks and embeddings count must match.")

        dimension = embeddings.shape[1]

        # Inner product on normalized vectors = cosine similarity
        self.index = faiss.IndexFlatIP(dimension)
        self.index.add(embeddings)

        self.chunks = chunks

    def search(self, query_embedding, top_k=3):
        """Find the most relevant document chunks."""

        if self.index is None:
            raise ValueError("Vector store is empty.")

        query_embedding = np.asarray(
            query_embedding,
            dtype="float32"
        ).reshape(1, -1)

        if query_embedding.shape[1] != self.index.d:
            raise ValueError("Query embedding dimension mismatch.")

        # Normalize query for cosine similarity
        faiss.normalize_L2(query_embedding)

        result_count = min(top_k, self.index.ntotal)

        scores, indices = self.index.search(
            query_embedding,
            result_count
        )

        results = []

        for score, index in zip(scores[0], indices[0]):
            if index == -1:
                continue

            results.append({
                "score": float(score),
                "chunk": self.chunks[index]
            })

        return results

    def save(self, index_path: str):
        """Persist the FAISS index and chunk metadata."""

        if self.index is None:
            raise ValueError("Cannot save an empty vector store.")

        index_path = Path(index_path)
        index_path.parent.mkdir(parents=True, exist_ok=True)

        metadata_path = index_path.with_suffix(".json")

        faiss.write_index(self.index, str(index_path))

        with open(metadata_path, "w", encoding="utf-8") as file:
            json.dump(self.chunks, file, ensure_ascii=False, indent=2)

    @classmethod
    def load(cls, index_path: str):
        """Load a previously saved FAISS index and its chunks."""

        index_path = Path(index_path)
        metadata_path = index_path.with_suffix(".json")

        if not index_path.exists() or not metadata_path.exists():
            raise FileNotFoundError("Saved vector index or metadata not found.")

        store = cls()

        store.index = faiss.read_index(str(index_path))

        with open(metadata_path, "r", encoding="utf-8") as file:
            store.chunks = json.load(file)

        if store.index.ntotal != len(store.chunks):
            raise ValueError("Vector index and chunk metadata are inconsistent.")

        return store