
from pathlib import Path

from app.services.document_processing.pdf_processor import extract_pdf_text
from app.services.document_processing.chunking import split_text_into_chunks
from app.services.document_processing.embeddings import generate_embeddings
from app.services.document_processing.vector_store import VectorStore
from app.services.storage import VECTOR_INDEXES_DIR


def process_document(document):
    """
    Process a saved PDF and create its persistent vector index.
    """

    # 1. Extract PDF text
    extracted_pages = extract_pdf_text(document.file_path)

    # 2. Split text into chunks
    chunks = split_text_into_chunks(extracted_pages)

    if not chunks:
        raise ValueError("No usable text chunks found.")

    # 3. Generate embeddings
    texts = [chunk["text"] for chunk in chunks]
    embeddings = generate_embeddings(texts)

    # 4. Create FAISS vector store
    vector_store = VectorStore()
    vector_store.add_documents(chunks, embeddings)

    # 5. Save the vector index permanently
    index_path = VECTOR_INDEXES_DIR / f"document_{document.id}.faiss"
    vector_store.save(str(index_path))

    return {
        "page_count": len(extracted_pages),
        "chunk_count": len(chunks),
        "index_path": str(index_path)
    }
