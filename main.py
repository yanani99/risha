from dotenv import load_dotenv

load_dotenv()

import asyncio
import json
import logging
import os
import secrets
import sqlite3
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse, JSONResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from jinja2 import TemplateNotFound
from pydantic import BaseModel

from services.gemini import generate_pattern

ENABLE_DOCS = os.environ.get("ENABLE_DOCS", "false").lower() in ("1", "true", "yes", "on")
app = FastAPI(
    docs_url="/docs" if ENABLE_DOCS else None,
    redoc_url="/redoc" if ENABLE_DOCS else None,
    openapi_url="/openapi.json" if ENABLE_DOCS else None,
)
GALLERY_DB_PATH = os.environ.get("GALLERY_DB_PATH", "gallery.db")
BASE_DIR = Path(__file__).resolve().parent
TEMPLATES_DIR = BASE_DIR / "templates"
STATIC_DIR = BASE_DIR / "static"
PRACTICE_DIR = BASE_DIR / "practice"
FALLBACK_DB_PATH = os.environ.get("GALLERY_DB_FALLBACK_PATH", "/tmp/gallery.db")
ACTIVE_GALLERY_DB_PATH = GALLERY_DB_PATH
logger = logging.getLogger("risha")
MAX_GENERATE_BODY_BYTES = int(os.environ.get("MAX_GENERATE_BODY_BYTES", str(12 * 1024 * 1024)))
MAX_GALLERY_BODY_BYTES = int(os.environ.get("MAX_GALLERY_BODY_BYTES", str(2 * 1024 * 1024)))
GALLERY_ADMIN_KEY = os.environ.get("GALLERY_ADMIN_KEY", "")
MAX_CONCURRENT_GENERATIONS = int(os.environ.get("MAX_CONCURRENT_GENERATIONS", "5"))
_generation_semaphore = asyncio.Semaphore(MAX_CONCURRENT_GENERATIONS)


def _db_candidates():
    candidates = [ACTIVE_GALLERY_DB_PATH, GALLERY_DB_PATH, FALLBACK_DB_PATH, "gallery.db"]
    out = []
    for c in candidates:
        if c and c not in out:
            out.append(c)
    return out


def _ensure_parent_dir(path_str: str):
    parent = Path(path_str).expanduser().parent
    if str(parent) not in ("", "."):
        parent.mkdir(parents=True, exist_ok=True)


def get_db_connection():
    global ACTIVE_GALLERY_DB_PATH
    last_err = None
    for candidate in _db_candidates():
        try:
            _ensure_parent_dir(candidate)
            conn = sqlite3.connect(candidate)
            conn.row_factory = sqlite3.Row
            ACTIVE_GALLERY_DB_PATH = candidate
            return conn
        except Exception as err:
            last_err = err
            continue
    raise sqlite3.OperationalError(
        f"Could not open gallery database. tried={_db_candidates()} last={last_err}"
    )


def init_gallery_db():
    conn = get_db_connection()
    try:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS designs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                comment TEXT DEFAULT '',
                grid_data TEXT NOT NULL,
                grid_width INTEGER NOT NULL,
                grid_height INTEGER NOT NULL,
                region TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT (datetime('now'))
            )
            """
        )
        conn.commit()
    finally:
        conn.close()


def cleanup_known_security_test_rows():
    conn = get_db_connection()
    try:
        conn.execute(
            """
            DELETE FROM designs
            WHERE lower(name) LIKE '%drop table%'
               OR lower(comment) LIKE '%onerror%'
               OR lower(comment) LIKE '%<script%'
               OR lower(comment) LIKE '%javascript:%'
            """
        )
        conn.commit()
    finally:
        conn.close()


def require_admin(request: Request) -> bool:
    if not GALLERY_ADMIN_KEY:
        return False
    supplied = request.headers.get("x-admin-key", "")
    return bool(supplied) and secrets.compare_digest(supplied, GALLERY_ADMIN_KEY)


def run():
    import uvicorn
    port = int(os.environ.get("PORT", 3000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=False)

app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")

templates = Jinja2Templates(directory=str(TEMPLATES_DIR))


class GenerateRequest(BaseModel):
    prompt: str = ""
    image_base64: str | None = None
    mime_type: str | None = None
    width: int = 30
    height: int = 30
    region: str = "ramallah"
    motif: str = ""
    repeat: str = "single"
    flow: str = "radial"
    density: str = "balanced"
    colors: list[str] = []


class GalleryCreateRequest(BaseModel):
    name: str
    comment: str = ""
    grid_data: list[list[str]]
    grid_width: int
    grid_height: int
    region: str


class GalleryAdminCleanupRequest(BaseModel):
    delete_known_tests: bool = True


@app.on_event("startup")
async def startup_event():
    try:
        init_gallery_db()
        cleanup_known_security_test_rows()
    except Exception as err:
        # Don't crash the app on startup if configured volume path is unavailable.
        logger.exception("Gallery DB initialization failed: %s", err)


@app.middleware("http")
async def security_middleware(request: Request, call_next):
    # Coarse payload limits to reduce accidental or abusive oversized requests.
    content_length = request.headers.get("content-length")
    if content_length and content_length.isdigit():
        body_size = int(content_length)
        if request.url.path == "/api/generate" and body_size > MAX_GENERATE_BODY_BYTES:
            return JSONResponse(status_code=413, content={"detail": "Payload too large"})
        if request.url.path == "/api/gallery" and body_size > MAX_GALLERY_BODY_BYTES:
            return JSONResponse(status_code=413, content={"detail": "Payload too large"})

    response = await call_next(request)

    # Baseline hardening headers.
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
    response.headers.setdefault("Cross-Origin-Opener-Policy", "same-origin")
    response.headers.setdefault("Cross-Origin-Resource-Policy", "same-site")
    response.headers.setdefault("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload")
    return response


@app.get("/")
async def index(request: Request):
    return templates.TemplateResponse("index.html", {"request": request})


@app.get("/about")
async def about(request: Request):
    return templates.TemplateResponse("about.html", {"request": request})


@app.get("/favicon.ico", include_in_schema=False)
async def favicon():
    return RedirectResponse(url="/static/favicon.svg")


@app.get("/gallery")
async def gallery(request: Request):
    try:
        return templates.TemplateResponse("gallery.html", {"request": request})
    except TemplateNotFound:
        return HTMLResponse(
            """
            <!doctype html>
            <html lang="en">
              <head>
                <meta charset="utf-8">
                <meta name="viewport" content="width=device-width, initial-scale=1">
                <title>Gallery Temporarily Unavailable</title>
                <style>
                  body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#f7f2ea;color:#1a120a;padding:24px}
                  .card{max-width:640px;margin:40px auto;background:#fff;border:1px solid #d8cbba;border-radius:10px;padding:20px}
                  a{color:#8b1515;text-decoration:none;font-weight:600}
                </style>
              </head>
              <body>
                <div class="card">
                  <h1>Gallery is loading soon</h1>
                  <p>This deploy is missing the gallery template. The app is still running.</p>
                  <p><a href="/">Back to Studio</a></p>
                </div>
              </body>
            </html>
            """,
            status_code=200,
        )


@app.get("/api/practice")
async def api_list_practice():
    designs = []
    if not PRACTICE_DIR.is_dir():
        return {"items": designs}
    for difficulty_dir in sorted(PRACTICE_DIR.iterdir()):
        if not difficulty_dir.is_dir():
            continue
        difficulty = difficulty_dir.name.replace(" designs", "").strip()
        for f in sorted(difficulty_dir.glob("*.json")):
            designs.append({
                "id": f.stem,
                "name": f.stem.replace("-", " ").replace("_", " ").title(),
                "difficulty": difficulty,
                "filename": f.name,
                "path": f"{difficulty_dir.name}/{f.name}",
            })
    return {"items": designs}


@app.get("/api/practice/{difficulty}/{filename}")
async def api_get_practice(difficulty: str, filename: str):
    safe_diff = Path(difficulty).name
    safe_file = Path(filename).name
    if not safe_file.endswith(".json"):
        return JSONResponse(status_code=400, content={"detail": "Invalid file"})
    filepath = PRACTICE_DIR / safe_diff / safe_file
    if not filepath.is_file():
        return JSONResponse(status_code=404, content={"detail": "Design not found"})
    try:
        data = json.loads(filepath.read_text(encoding="utf-8"))
        return data
    except Exception:
        return JSONResponse(status_code=500, content={"detail": "Failed to load design"})


@app.post("/api/generate")
async def api_generate(body: GenerateRequest):
    if _generation_semaphore.locked():
        logger.warning("Generation queue full (%d concurrent)", MAX_CONCURRENT_GENERATIONS)
        return JSONResponse(
            status_code=503,
            content={
                "detail": "Server is busy generating patterns for other users. Please try again in a moment.",
                "retryable": True,
            },
        )
    try:
        async with _generation_semaphore:
            result = await generate_pattern(
                prompt=body.prompt,
                image_base64=body.image_base64,
                mime_type=body.mime_type,
                width=body.width,
                height=body.height,
                region=body.region,
                motif=body.motif,
                repeat=body.repeat,
                flow=body.flow,
                density=body.density,
                colors=body.colors,
            )
            return result
    except Exception as e:
        logger.exception("Generation failed: %s", e)
        return JSONResponse(
            status_code=500,
            content={"detail": "Internal server error", "retryable": True},
        )


@app.post("/api/gallery")
async def api_post_gallery(body: GalleryCreateRequest):
    try:
        init_gallery_db()
        cleanup_known_security_test_rows()
        name = (body.name or "").strip()[:64] or "Anonymous"
        comment = (body.comment or "").strip()[:600]
        region = (body.region or "").strip()[:64] or "ramallah"

        if body.grid_width < 1 or body.grid_height < 1:
            return JSONResponse(status_code=400, content={"detail": "Invalid grid size"})
        if body.grid_width > 400 or body.grid_height > 400:
            return JSONResponse(status_code=400, content={"detail": "Grid too large"})

        if len(body.grid_data) != body.grid_height:
            return JSONResponse(status_code=400, content={"detail": "grid_data height mismatch"})
        for row in body.grid_data:
            if not isinstance(row, list) or len(row) != body.grid_width:
                return JSONResponse(status_code=400, content={"detail": "grid_data width mismatch"})

        conn = get_db_connection()
        try:
            cur = conn.execute(
                """
                INSERT INTO designs (name, comment, grid_data, grid_width, grid_height, region)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (
                    name,
                    comment,
                    json.dumps(body.grid_data),
                    body.grid_width,
                    body.grid_height,
                    region,
                ),
            )
            conn.commit()
            design_id = cur.lastrowid
        finally:
            conn.close()

        return {"ok": True, "id": design_id}
    except Exception as e:
        logger.exception("Gallery publish failed: %s", e)
        return JSONResponse(status_code=500, content={"detail": "Internal server error"})


@app.get("/api/gallery")
async def api_get_gallery(limit: int = 50):
    try:
        init_gallery_db()
        max_items = max(1, min(limit, 100))
        conn = get_db_connection()
        try:
            conn.execute(
                """
                DELETE FROM designs
                WHERE instr(lower(name), 'drop table') > 0
                   OR instr(lower(comment), 'onerror') > 0
                   OR instr(lower(comment), '<script') > 0
                   OR instr(lower(comment), 'javascript:') > 0
                """
            )
            conn.commit()
            rows = conn.execute(
                """
                SELECT id, name, comment, grid_data, grid_width, grid_height, region, created_at
                FROM designs
                WHERE instr(lower(name), 'drop table') = 0
                  AND instr(lower(comment), 'onerror') = 0
                  AND instr(lower(comment), '<script') = 0
                  AND instr(lower(comment), 'javascript:') = 0
                ORDER BY datetime(created_at) DESC, id DESC
                LIMIT ?
                """,
                (max_items,),
            ).fetchall()
        finally:
            conn.close()

        items = []
        for row in rows:
            try:
                grid_data = json.loads(row["grid_data"])
            except Exception:
                grid_data = []
            items.append(
                {
                    "id": row["id"],
                    "name": row["name"],
                    "comment": row["comment"],
                    "grid_data": grid_data,
                    "grid_width": row["grid_width"],
                    "grid_height": row["grid_height"],
                    "region": row["region"],
                    "created_at": row["created_at"],
                }
            )

        return {"items": items}
    except Exception as e:
        logger.exception("Gallery fetch failed: %s", e)
        return JSONResponse(status_code=500, content={"detail": "Internal server error"})


@app.delete("/api/gallery/{design_id}")
async def api_delete_gallery(design_id: int, request: Request):
    try:
        if design_id < 1:
            return JSONResponse(status_code=400, content={"detail": "Invalid design id"})
        if not GALLERY_ADMIN_KEY:
            return JSONResponse(
                status_code=503,
                content={"detail": "Admin delete not configured on this deploy"},
            )
        if not require_admin(request):
            return JSONResponse(status_code=403, content={"detail": "Invalid admin key"})

        conn = get_db_connection()
        try:
            cur = conn.execute("DELETE FROM designs WHERE id = ?", (design_id,))
            conn.commit()
            deleted = int(cur.rowcount or 0)
        finally:
            conn.close()

        if deleted == 0:
            return JSONResponse(status_code=404, content={"detail": "Design not found"})
        return {"ok": True, "deleted": deleted, "id": design_id}
    except Exception as e:
        logger.exception("Gallery delete failed: %s", e)
        return JSONResponse(status_code=500, content={"detail": "Internal server error"})


@app.post("/api/gallery/admin/cleanup")
async def api_admin_cleanup_gallery(body: GalleryAdminCleanupRequest, request: Request):
    try:
        if not GALLERY_ADMIN_KEY:
            return JSONResponse(
                status_code=503,
                content={"detail": "Admin cleanup not configured on this deploy"},
            )
        if not require_admin(request):
            return JSONResponse(status_code=403, content={"detail": "Invalid admin key"})
        if not body.delete_known_tests:
            return {"ok": True, "deleted": 0}

        conn = get_db_connection()
        try:
            cur = conn.execute(
                """
                DELETE FROM designs
                WHERE instr(lower(name), 'drop table') > 0
                   OR instr(lower(comment), 'onerror') > 0
                   OR instr(lower(comment), '<script') > 0
                   OR instr(lower(comment), 'javascript:') > 0
                """
            )
            conn.commit()
            deleted = int(cur.rowcount or 0)
        finally:
            conn.close()

        return {"ok": True, "deleted": deleted}
    except Exception as e:
        logger.exception("Gallery admin cleanup failed: %s", e)
        return JSONResponse(status_code=500, content={"detail": "Internal server error"})
