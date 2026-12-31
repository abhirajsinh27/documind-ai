
def split_text_into_chunks(extracted_pages, chunk_size=200, overlap=30):
    chunks = []
    chunk_id = 0

    for page_data in extracted_pages:
        page_number = page_data["page"]
        text = page_data["text"]

        words = text.split()

        if not words:
            continue

        start = 0

        while start < len(words):
            end = start + chunk_size
            chunk_words = words[start:end]

            chunk_text = " ".join(chunk_words).strip()

            if chunk_text:
                chunks.append({
                    "chunk_id": chunk_id,
                    "page": page_number,
                    "text": chunk_text
                })

                chunk_id += 1

            if end >= len(words):
                break

            start = end - overlap

    return chunks
