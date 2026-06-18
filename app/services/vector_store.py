import uuid
from functools import lru_cache

import chromadb
from chromadb.config import Settings as ChromaSettings
from langchain_text_splitters import RecursiveCharacterTextSplitter

from app.core.config import settings


class VectorStoreService:
    def __init__(self) -> None:
        self._client = chromadb.PersistentClient(
            path=settings.chroma_persist_dir,
            settings=ChromaSettings(anonymized_telemetry=False),
        )
        self._collection = self._client.get_or_create_collection(
            name="knovara_notes",
            metadata={"hnsw:space": "cosine"},
        )
        self._splitter = RecursiveCharacterTextSplitter(
            chunk_size=settings.rag_chunk_size,
            chunk_overlap=settings.rag_chunk_overlap,
        )

    def _chunk_id(self, note_id: uuid.UUID, chunk_index: int) -> str:
        return f"{note_id}:{chunk_index}"

    def index_note(
        self,
        *,
        note_id: uuid.UUID,
        owner_id: uuid.UUID,
        title: str,
        content: str,
    ) -> None:
        self.delete_note(note_id)
        chunks = self._splitter.split_text(f"{title}\n\n{content}")
        if not chunks:
            return

        self._collection.add(
            ids=[self._chunk_id(note_id, i) for i in range(len(chunks))],
            documents=chunks,
            metadatas=[
                {
                    "note_id": str(note_id),
                    "owner_id": str(owner_id),
                    "title": title,
                    "chunk_index": i,
                }
                for i in range(len(chunks))
            ],
        )

    def delete_note(self, note_id: uuid.UUID) -> None:
        existing = self._collection.get(where={"note_id": str(note_id)})
        if existing["ids"]:
            self._collection.delete(ids=existing["ids"])

    def search(
        self,
        *,
        query: str,
        owner_id: uuid.UUID,
        top_k: int | None = None,
        note_ids: list[uuid.UUID] | None = None,
    ) -> list[dict]:
        k = top_k or settings.rag_top_k
        where: dict | None = {"owner_id": str(owner_id)}
        if note_ids:
            where = {
                "$and": [
                    {"owner_id": str(owner_id)},
                    {"note_id": {"$in": [str(nid) for nid in note_ids]}},
                ]
            }

        results = self._collection.query(
            query_texts=[query],
            n_results=k,
            where=where,
        )

        hits: list[dict] = []
        if not results["ids"] or not results["ids"][0]:
            return hits

        for doc_id, document, metadata, distance in zip(
            results["ids"][0],
            results["documents"][0],
            results["metadatas"][0],
            results["distances"][0],
            strict=True,
        ):
            score = max(0.0, 1.0 - float(distance))
            hits.append(
                {
                    "chunk_id": doc_id,
                    "note_id": uuid.UUID(metadata["note_id"]),
                    "title": metadata["title"],
                    "content": document,
                    "score": score,
                }
            )
        return hits


@lru_cache
def get_vector_store() -> VectorStoreService:
    return VectorStoreService()