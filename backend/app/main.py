from contextlib import asynccontextmanager
import logging
from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from starlette.middleware.base import BaseHTTPMiddleware

from app.core.config import settings
from app.api.routes import router as api_router
from app.services.database import db_service

@asynccontextmanager
async def lifespan(_app: FastAPI):
    await db_service.connect()
    try:
        yield
    finally:
        await db_service.disconnect()

logger = logging.getLogger("portfolio")

# --- Rate Limiter (uses client IP) ---
limiter = Limiter(key_func=get_remote_address, default_limits=["120/minute"])

# --- Security Headers Middleware ---
class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response: Response = await call_next(request)
        # Prevent browsers from sniffing content type
        response.headers["X-Content-Type-Options"] = "nosniff"
        # Prevent clickjacking
        response.headers["X-Frame-Options"] = "DENY"
        # XSS protection for older browsers
        response.headers["X-XSS-Protection"] = "1; mode=block"
        # Referrer policy: don't leak full URL to external sites
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        # Permissions policy: disable unnecessary browser features
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
        # HSTS: enforce HTTPS in production
        if settings.ENV == "production":
            response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        return response

app = FastAPI(
    title="Rohan Ghalib Portfolio - SDUI Engine",
    lifespan=lifespan,
    description=(
        "Automated, Git-Ops driven Headless Portfolio API and Server-Driven UI (SDUI) architecture. "
        "Articles can be individually password-protected via frontmatter.\n\n"
        "To access a locked article:\n"
        "- **Query param:** `GET /api/articles/{id}?password=yourpassword`\n"
        "- **Header:** `x-article-password: yourpassword`\n"
        "- **POST unlock:** `POST /api/articles/{id}/unlock` with `{\"password\": \"...\"}`"
    ),
    version="2.0.0",
    # Disable openapi in production to avoid leaking schema
    openapi_url="/openapi.json" if settings.ENV != "production" else None,
    docs_url="/docs" if settings.ENV != "production" else None,
    redoc_url="/redoc" if settings.ENV != "production" else None,
)

# --- Attach Rate Limiter ---
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
app.add_middleware(SlowAPIMiddleware)

# --- Security Headers ---
app.add_middleware(SecurityHeadersMiddleware)

# --- Strict CORS ---
# In production: only your actual domain is allowed.
# In development: allow localhost:5173 (Vite) and localhost:3000 (Next.js dev).
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "x-article-password", "x-revalidate-token", "Authorization"],
    max_age=86400,  # Cache preflight 24h
)

# --- Static Public Assets ---
if settings.PUBLIC_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(settings.PUBLIC_DIR)), name="static")
    books_dir = settings.PUBLIC_DIR / "books"
    if books_dir.exists():
        app.mount("/books", StaticFiles(directory=str(books_dir)), name="books")

# --- API Routes ---
app.include_router(api_router, prefix="/api")

# --- Root Health Check ---
@app.get("/", summary="Root Health Check")
def root():
    return {
        "status": "online",
        "service": "Rohan Ghalib Portfolio SDUI Engine",
        "version": "2.0.0",
        "docs": "/docs" if settings.ENV != "production" else "disabled in production",
        "endpoints": {
            "home": "/api/home",
            "pages": "/api/pages",
            "projects": "/api/projects",
            "articles": "/api/articles",
            "books": "/api/books",
            "photos": "/api/photos",
            "theme": "/api/theme",
            "siteMeta": "/api/site-meta",
            "nowPlaying": "/api/now-playing",
            "revalidate": "/api/revalidate"
        }
    }
