from fastapi import APIRouter, Depends

from app.dependencies.auth import get_current_user
from app.models.user import User
from app.schemas.chat import ChatRequest, ChatResponse, ChatSource
from app.services.rag import RAGService, get_rag_service

router = APIRouter(prefix="/chat", tags=["Chat"])


@router.post("/", response_model=ChatResponse)
async def chat_with_notes(
    request: ChatRequest,
    current_user: User = Depends(get_current_user),
    rag_service: RAGService = Depends(get_rag_service),
):
    result = await rag_service.chat(
        question=request.question,
        owner_id=current_user.id,
        note_ids=request.note_ids,
    )
    return ChatResponse(
        answer=result["answer"],
        sources=[ChatSource(**source) for source in result["sources"]],
        model=result["model"],
    )