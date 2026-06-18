import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_register_and_login(client: AsyncClient):
    register_response = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "alice@example.com",
            "password": "securepass123",
            "full_name": "Alice",
        },
    )
    assert register_response.status_code == 201
    data = register_response.json()
    assert data["email"] == "alice@example.com"
    assert "id" in data

    login_response = await client.post(
        "/api/v1/auth/login/json",
        json={"email": "alice@example.com", "password": "securepass123"},
    )
    assert login_response.status_code == 200
    token_data = login_response.json()
    assert "access_token" in token_data
    assert token_data["token_type"] == "bearer"


@pytest.mark.asyncio
async def test_duplicate_register_fails(client: AsyncClient):
    payload = {
        "email": "bob@example.com",
        "password": "securepass123",
    }
    await client.post("/api/v1/auth/register", json=payload)
    response = await client.post("/api/v1/auth/register", json=payload)
    assert response.status_code == 400