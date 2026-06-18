import logging
import uuid
from functools import lru_cache

import httpx
from langchain_core.prompts import ChatPromptTemplate

from app.core.config import settings
from app.services.vector_store import VectorStoreService, get_vector_store

logger = logging.getLogger(__name__)


class RAGService:
    def __init__(self, vector_store: VectorStoreService) -> None:
        self._vector_store = vector_store
        self._llm = None
        self._model_name = self._resolve_model_name()

    def _resolve_model_name(self) -> str:
        if settings.openai_api_key:
            return settings.openai_model
        return f"ollama:{settings.ollama_model}"

    def _ollama_available(self) -> bool:
        try:
            response = httpx.get(
                f"{settings.ollama_base_url.rstrip('/')}/api/tags",
                timeout=2.0,
            )
            return response.status_code == 200
        except httpx.HTTPError:
            return False

    def _build_llm(self):
        if settings.openai_api_key:
            try:
                from langchain_openai import ChatOpenAI

                return ChatOpenAI(
                    api_key=settings.openai_api_key,
                    model=settings.openai_model,
                    temperature=0.2,
                )
            except ImportError:
                logger.warning("langchain-openai not installed; falling back")

        if not self._ollama_available():
            return None

        try:
            from langchain_ollama import ChatOllama

            return ChatOllama(
                base_url=settings.ollama_base_url,
                model=settings.ollama_model,
                temperature=0.2,
            )
        except ImportError:
            logger.warning("langchain-ollama not installed; using extractive fallback")
            return None

    def _get_llm(self):
        if self._llm is None:
            self._llm = self._build_llm()
        return self._llm

    @staticmethod
    def _extractive_answer(question: str, context_blocks: list[str]) -> str:
        excerpts = "\n\n".join(
            f"• {block.replace(chr(10), ' ')[:400]}" for block in context_blocks[:3]
        )
        return (
            f'Here is what your notes say about "{question}":\n\n'
            f"{excerpts}\n\n"
            "(AI model offline — showing direct excerpts from your notes.)"
        )

    async def chat(
        self,
        *,
        question: str,
        owner_id: uuid.UUID,
        note_ids: list[uuid.UUID] | None = None,
    ) -> dict:
        hits = self._vector_store.search(
            query=question,
            owner_id=owner_id,
            note_ids=note_ids,
        )

        if not hits:
            return {
                "answer": (
                    "I could not find relevant notes in your knowledge base for that question. "
                    "Try adding more notes or rephrasing your question."
                ),
                "sources": [],
                "model": "none",
            }

        context_blocks = []
        sources = []
        seen_notes: set[uuid.UUID] = set()

        for hit in hits:
            context_blocks.append(f"[Note: {hit['title']}]\n{hit['content']}")
            if hit["note_id"] not in seen_notes:
                seen_notes.add(hit["note_id"])
                sources.append(
                    {
                        "note_id": hit["note_id"],
                        "title": hit["title"],
                        "snippet": hit["content"][:300],
                        "score": hit["score"],
                    }
                )

        llm = self._get_llm()
        if llm is None:
            return {
                "answer": self._extractive_answer(question, context_blocks),
                "sources": sources,
                "model": "extractive-fallback",
            }

        prompt = ChatPromptTemplate.from_messages(
            [
                (
                    "system",
                    "You are Knovara, a personal knowledge assistant. "
                    "Answer the user's question using ONLY the provided note excerpts. "
                    "If the notes do not contain enough information, say so clearly. "
                    "Be concise and cite note titles when relevant.",
                ),
                (
                    "human",
                    "Question: {question}\n\nRelevant notes:\n{context}",
                ),
            ]
        )

        try:
            chain = prompt | llm
            response = await chain.ainvoke(
                {
                    "question": question,
                    "context": "\n\n---\n\n".join(context_blocks),
                }
            )
            answer = response.content if hasattr(response, "content") else str(response)
            return {
                "answer": answer,
                "sources": sources,
                "model": self._model_name,
            }
        except Exception as exc:
            logger.warning("LLM call failed, using extractive fallback: %s", exc)
            return {
                "answer": self._extractive_answer(question, context_blocks),
                "sources": sources,
                "model": "extractive-fallback",
            }


@lru_cache
def get_rag_service() -> RAGService:
    return RAGService(get_vector_store())