import uuid
from datetime import UTC, datetime

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.dependencies.auth import get_current_user
from app.models.note import Note
from app.models.user import User
from app.schemas.note import NoteCreate, NoteResponse, NoteSearchResult, NoteUpdate
from app.services.vector_store import VectorStoreService, get_vector_store

router = APIRouter(prefix="/notes", tags=["Notes"])


def _index_note_background(
    vector_store: VectorStoreService,
    *,
    note_id: uuid.UUID,
    owner_id: uuid.UUID,
    title: str,
    content: str,
) -> None:
    vector_store.index_note(
        note_id=note_id,
        owner_id=owner_id,
        title=title,
        content=content,
    )


def _delete_note_background(
    vector_store: VectorStoreService,
    note_id: uuid.UUID,
) -> None:
    vector_store.delete_note(note_id)


@router.post("/", response_model=NoteResponse, status_code=status.HTTP_201_CREATED)
async def create_note(
    note_in: NoteCreate,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    vector_store: VectorStoreService = Depends(get_vector_store),
):
    note = Note(
        title=note_in.title,
        content=note_in.content,
        owner_id=current_user.id,
    )
    db.add(note)
    await db.flush()
    await db.refresh(note)

    background_tasks.add_task(
        _index_note_background,
        vector_store,
        note_id=note.id,
        owner_id=current_user.id,
        title=note.title,
        content=note.content,
    )
    return note


@router.get("/", response_model=list[NoteResponse])
async def get_all_notes(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Note).where(Note.owner_id == current_user.id).order_by(Note.updated_at.desc())
    )
    return result.scalars().all()


@router.get("/search", response_model=list[NoteSearchResult])
async def search_notes(
    q: str = Query(..., min_length=1, max_length=500),
    limit: int = Query(5, ge=1, le=20),
    current_user: User = Depends(get_current_user),
    vector_store: VectorStoreService = Depends(get_vector_store),
):
    hits = vector_store.search(query=q, owner_id=current_user.id, top_k=limit)
    seen: set[uuid.UUID] = set()
    results: list[NoteSearchResult] = []

    for hit in hits:
        if hit["note_id"] in seen:
            continue
        seen.add(hit["note_id"])
        results.append(
            NoteSearchResult(
                note_id=hit["note_id"],
                title=hit["title"],
                content_snippet=hit["content"][:300],
                score=hit["score"],
            )
        )
    return results


@router.get("/{note_id}", response_model=NoteResponse)
async def get_note(
    note_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Note).where(Note.id == note_id, Note.owner_id == current_user.id)
    )
    note = result.scalar_one_or_none()
    if note is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Note not found")
    return note


@router.put("/{note_id}", response_model=NoteResponse)
async def update_note(
    note_id: uuid.UUID,
    note_in: NoteUpdate,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    vector_store: VectorStoreService = Depends(get_vector_store),
):
    if note_in.title is None and note_in.content is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least one field (title or content) must be provided",
        )

    result = await db.execute(
        select(Note).where(Note.id == note_id, Note.owner_id == current_user.id)
    )
    note = result.scalar_one_or_none()
    if note is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Note not found")

    if note_in.title is not None:
        note.title = note_in.title
    if note_in.content is not None:
        note.content = note_in.content
    note.updated_at = datetime.now(UTC)

    await db.flush()
    await db.refresh(note)

    background_tasks.add_task(
        _index_note_background,
        vector_store,
        note_id=note.id,
        owner_id=current_user.id,
        title=note.title,
        content=note.content,
    )
    return note


@router.delete("/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_note(
    note_id: uuid.UUID,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    vector_store: VectorStoreService = Depends(get_vector_store),
):
    result = await db.execute(
        select(Note).where(Note.id == note_id, Note.owner_id == current_user.id)
    )
    note = result.scalar_one_or_none()
    if note is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Note not found")

    await db.delete(note)
    background_tasks.add_task(_delete_note_background, vector_store, note_id)