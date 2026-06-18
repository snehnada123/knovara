import pytest
from httpx import ASGITransport, AsyncClient

from tests.conftest import auth_headers


@pytest.mark.asyncio
async def test_update_note_requires_at_least_one_field(client: AsyncClient, auth_headers: dict):
    create = await client.post(
        "/api/v1/notes/",
        json={"title": "Edge", "content": "Case"},
        headers=auth_headers,
    )
    note_id = create.json()["id"]

    response = await client.put(
        f"/api/v1/notes/{note_id}",
        json={},
        headers=auth_headers,
    )
    assert response.status_code == 400


@pytest.mark.asyncio
async def test_get_nonexistent_note_returns_404(client: AsyncClient, auth_headers: dict):
    response = await client.get(
        "/api/v1/notes/00000000-0000-0000-0000-000000000099",
        headers=auth_headers,
    )
    assert response.status_code == 404