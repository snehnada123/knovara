import uuid
from typing import Optional

from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=2000)
    note_ids: Optional[list[uuid.UUID]] = None


class ChatSource(BaseModel):
    note_id: uuid.UUID
    title: str
    snippet: str
    score: float


class ChatResponse(BaseModel):
    answer: str
    sources: list[ChatSource]
    model: str