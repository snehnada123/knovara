# Knovara

**Personal AI Knowledge Base API** — store notes, search them semantically, and chat with your knowledge using RAG.

Built with FastAPI, SQLAlchemy, ChromaDB, and LangChain.

## Features

- **Notes CRUD** — create, read, update, delete personal notes
- **JWT Authentication** — register, login, per-user note isolation
- **Semantic Search** — vector search across your notes (ChromaDB)
- **RAG Chat** — ask questions and get answers grounded in your notes (Ollama or OpenAI)
- **PostgreSQL ready** — SQLite by default, swap to PostgreSQL via env

## Tech Stack

| Layer | Technology |
|-------|------------|
| API | FastAPI 0.137+ |
| Database | SQLAlchemy 2.0 (async) + SQLite / PostgreSQL |
| Auth | JWT (python-jose) + bcrypt |
| Vector DB | ChromaDB |
| AI | LangChain + Ollama (default) or OpenAI |

## Quick Start

### One-command start (recommended)

```powershell
cd $env:USERPROFILE\Desktop\knovara
.\scripts\start.ps1
```

This installs dependencies, creates `.env`, and launches both servers:
- **Web App:** http://127.0.0.1:5173
- **API Docs:** http://127.0.0.1:8000/docs

### Production mode (single server)

```powershell
.\scripts\start-production.ps1
```

Builds the frontend and serves API + UI on http://127.0.0.1:8000

### Manual start

```powershell
# Backend
cd $env:USERPROFILE\Desktop\knovara
uv sync --extra dev
Copy-Item .env.example .env -ErrorAction SilentlyContinue
$env:PYTHONPATH = "."; .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload

# Frontend (new terminal)
cd frontend && npm install && npm run dev
```

### Run tests

```powershell
$env:PYTHONPATH = "."; .\.venv\Scripts\python.exe -m pytest -v
```

### 4. (Optional) Start PostgreSQL + Ollama via Docker

```powershell
docker compose up -d
```

Then update `.env`:

```
DATABASE_URL=postgresql+asyncpg://knovara:knovara@localhost:5432/knovara
OLLAMA_BASE_URL=http://localhost:11434
```

Pull an Ollama model:

```powershell
docker exec -it knovara-ollama ollama pull llama3.2
```

## API Overview

All endpoints under `/api/v1` unless noted.

### Auth

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | Create account |
| POST | `/auth/login` | Login (form-urlencoded, for Swagger) |
| POST | `/auth/login/json` | Login (JSON) |

### Users

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/users/me` | Current user profile |

### Notes (auth required)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/notes/` | Create note |
| GET | `/notes/` | List your notes |
| GET | `/notes/search?q=...` | Semantic search |
| GET | `/notes/{id}` | Get one note |
| PUT | `/notes/{id}` | Update note |
| DELETE | `/notes/{id}` | Delete note |

### Chat (auth required)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/chat/` | Ask a question over your notes (RAG) |

## Usage Example

```powershell
# Register
Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/v1/auth/register" -Method Post -ContentType "application/json" -Body '{"email":"you@example.com","password":"securepass123"}'

# Login
$token = (Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/v1/auth/login/json" -Method Post -ContentType "application/json" -Body '{"email":"you@example.com","password":"securepass123"}').access_token

# Create a note
$headers = @{ Authorization = "Bearer $token" }
Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/v1/notes/" -Method Post -Headers $headers -ContentType "application/json" -Body '{"title":"Python Tips","content":"Use list comprehensions for concise loops."}'

# Chat with your notes
Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/v1/chat/" -Method Post -Headers $headers -ContentType "application/json" -Body '{"question":"What Python tips do I have?"}'
```

## OpenAI instead of Ollama

Install the optional extra and set your API key:

```powershell
uv sync --extra dev --extra openai
```

```
OPENAI_API_KEY=sk-your-key-here
```

## Tests

```powershell
$env:PYTHONPATH = "."; .\.venv\Scripts\python.exe -m pytest -v
```

## Frontend

React + TypeScript + Tailwind CSS web app with:

- **Login / Register** — JWT authentication
- **Notes** — create, edit, delete notes
- **Search** — semantic search across your notes
- **Chat** — RAG-powered Q&A over your knowledge base

```powershell
cd frontend
npm run dev      # development at http://127.0.0.1:5173
npm run build    # production build to frontend/dist
```

## Project Structure

```
knovara/
├── app/
│   ├── main.py              # FastAPI entry + lifespan
│   ├── core/                # config, database, security
│   ├── models/              # SQLAlchemy models
│   ├── schemas/             # Pydantic schemas
│   ├── routers/             # API routes
│   ├── dependencies/        # FastAPI dependencies
│   └── services/            # vector store + RAG
├── frontend/                # React web app
│   ├── src/
│   │   ├── pages/           # Login, Notes, Search, Chat
│   │   ├── components/      # UI components
│   │   ├── api/             # API client
│   │   └── context/         # Auth state
│   └── vite.config.ts       # dev proxy to backend
├── tests/
├── docker-compose.yml       # PostgreSQL + Ollama
├── .env.example
└── pyproject.toml
```

## Roadmap Status

| Phase | Feature | Status |
|-------|---------|--------|
| 0 | Basic FastAPI + CRUD | Done |
| 1 | Database persistence | Done |
| 2 | JWT Authentication | Done |
| 3 | Vector DB + embeddings | Done |
| 4 | LangChain RAG chat | Done |
| 5 | Frontend web app | Done |

## Chat without Ollama/OpenAI

Chat works out of the box using **extractive fallback** (pulls relevant note excerpts). For full AI answers, either:

- Run Ollama: `docker compose up -d` then `docker exec -it knovara-ollama ollama pull llama3.2`
- Or set `OPENAI_API_KEY` in `.env` and run `uv sync --extra openai`

## License

MIT