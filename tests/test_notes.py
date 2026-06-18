import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_notes_crud_requires_auth(client: AsyncClient):
    response = await client.get("/api/v1/notes/")
    assert response.status_code == 401


@pytest.mark.asyncio
async def test_notes_crud(client: AsyncClient, auth_headers: dict[str, str]):
    create_response = await client.post(
        "/api/v1/notes/",
        json={"title": "My Note", "content": "Hello world content"},
        headers=auth_headers,
    )
    assert create_response.status_code == 201
    note = create_response.json()
    note_id = note["id"]

    list_response = await client.get("/api/v1/notes/", headers=auth_headers)
    assert list_response.status_code == 200
    assert len(list_response.json()) == 1

    get_response = await client.get(f"/api/v1/notes/{note_id}", headers=auth_headers)
    assert get_response.status_code == 200
    assert get_response.json()["title"] == "My Note"

    update_response = await client.put(
        f"/api/v1/notes/{note_id}",
        json={"title": "Updated Note"},
        headers=auth_headers,
    )
    assert update_response.status_code == 200
    assert update_response.json()["title"] == "Updated Note"

    delete_response = await client.delete(f"/api/v1/notes/{note_id}", headers=auth_headers)
    assert delete_response.status_code == 204

    missing_response = await client.get(f"/api/v1/notes/{note_id}", headers=auth_headers)
    assert missing_response.status_code == 404