from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.core.config import settings
from app.core.database import init_db
from app.routers import auth, chat, notes, users

FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend" / "dist"
SPA_ROUTES = ("login", "register", "notes", "search", "chat")


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield


app = FastAPI(
    title=settings.app_name,
    description="Personal AI Knowledge Base API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix=settings.api_v1_prefix)
app.include_router(users.router, prefix=settings.api_v1_prefix)
app.include_router(notes.router, prefix=settings.api_v1_prefix)
app.include_router(chat.router, prefix=settings.api_v1_prefix)


@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "api": settings.api_v1_prefix,
        "frontend_built": FRONTEND_DIR.is_dir() and (FRONTEND_DIR / "index.html").exists(),
    }


@app.get("/api")
async def api_info():
    return {
        "message": "Welcome to Knovara!",
        "status": "running",
        "docs": "/docs",
        "api_prefix": settings.api_v1_prefix,
    }


def _serve_frontend_index():
    index = FRONTEND_DIR / "index.html"
    if not index.exists():
        raise HTTPException(
            status_code=404,
            detail="Frontend not built. Run: cd frontend && npm run build",
        )
    return FileResponse(index)


@app.get("/")
async def root():
    if FRONTEND_DIR.is_dir() and (FRONTEND_DIR / "index.html").exists():
        return _serve_frontend_index()
    return {
        "message": "Welcome to Knovara!",
        "status": "running",
        "docs": "/docs",
        "api_prefix": settings.api_v1_prefix,
        "hint": "Build frontend with: cd frontend && npm run build",
    }


async def spa_route():
    return _serve_frontend_index()


for spa_path in SPA_ROUTES:
    app.add_api_route(f"/{spa_path}", spa_route, methods=["GET"])


if (FRONTEND_DIR / "assets").is_dir():
    app.mount("/assets", StaticFiles(directory=FRONTEND_DIR / "assets"), name="assets")

if (FRONTEND_DIR / "favicon.svg").is_file():

    @app.get("/favicon.svg")
    async def favicon():
        return FileResponse(FRONTEND_DIR / "favicon.svg")