import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_chat_requires_auth(client: AsyncClient):
    response = await client.post(
        "/api/v1/chat/",
        json={"question": "What do my notes say?"},
    )
    assert response.status_code == 401


@pytest.mark.asyncio
async def test_chat_with_notes(client: AsyncClient, auth_headers: dict):
    await client.post(
        "/api/v1/chat/",
        json={"question": "anything"},
        headers=auth_headers,
    )

    create = await client.post(
        "/api/v1/notes/",
        json={
            "title": "Machine Learning",
            "content": "Neural networks learn patterns from labeled training data.",
        },
        headers=auth_headers,
    )
    assert create.status_code == 201

    response = await client.post(
        "/api/v1/chat/",
        json={"question": "What do my notes say about machine learning?"},
        headers=auth_headers,
    )
    assert response.status_code == 200
    data = response.json()
    assert data["answer"]
    assert isinstance(data["sources"], list)
    assert data["model"]