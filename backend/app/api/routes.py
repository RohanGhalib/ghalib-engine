import hmac
import hashlib
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, HTTPException, Query, Header, Request
from pydantic import BaseModel

from app.core.config import settings
from app.schemas.models import (
    PageData,
    Project,
    Article,
    Book,
    Photo,
    ThemeConfig,
    SiteMeta,
    SpotifyTrack
)
from app.services.content import content_manager
from app.services.spotify import spotify_service
from app.services.github_stats import get_contributions
from app.services.database import db_service

router = APIRouter()

class UnlockArticleRequest(BaseModel):
    password: str

# --- SDUI Page Routes ---

@router.get("/pages", response_model=List[str], summary="Get all SDUI page slugs")
async def get_all_page_slugs():
    return content_manager.get_all_page_slugs()

@router.get("/pages/{slug}", response_model=PageData, summary="Get SDUI configuration for a page")
async def get_page_by_slug(slug: str):
    page = content_manager.get_page(slug)
    if not page:
        raise HTTPException(status_code=404, detail=f"Page '{slug}' not found")
    return page

@router.get("/home", response_model=PageData, summary="Direct shortcut to /pages/home")
async def get_home_page():
    page = content_manager.get_page("home")
    if not page:
        raise HTTPException(status_code=404, detail="Home page not found")
    return page

# --- Domain Content Endpoints ---

@router.get("/projects", response_model=List[Project], summary="Get all portfolio projects")
async def get_projects(tag: str = Query(None, description="Optional tag filter")):
    projects = content_manager.get_projects()
    if tag:
        return [p for p in projects if tag.lower() in [t.lower() for t in p.tags]]
    return projects

@router.get("/projects/{project_id}", response_model=Project, summary="Get project by id")
async def get_project(project_id: str):
    project = content_manager.get_project_by_id(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project

@router.get("/articles", response_model=List[Article], summary="Get all articles (locked articles return previews)")
async def get_articles():
    return content_manager.get_articles()

@router.get("/articles/{article_id}", response_model=Article, summary="Get article by id (supports password in query or x-article-password header)")
async def get_article(
    article_id: str,
    password: Optional[str] = Query(None, description="Password to unlock if article is protected"),
    x_article_password: Optional[str] = Header(None, alias="x-article-password")
):
    token = password or x_article_password
    article = content_manager.get_article_by_id(article_id, password=token)
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")
    
    if article.is_locked and article.preview_only and token:
        raise HTTPException(status_code=401, detail="Incorrect article password")
        
    return article

@router.post("/articles/{article_id}/unlock", response_model=Article, summary="Unlock a password-protected article")
async def unlock_article(article_id: str, payload: UnlockArticleRequest):
    if not content_manager.verify_article_password(article_id, payload.password):
        raise HTTPException(status_code=401, detail="Invalid password for this article")
    
    article = content_manager.get_article_by_id(article_id, password=payload.password)
    return article

@router.get("/books", response_model=List[Book], summary="Get all 3D bookshelf library entries")
async def get_books(category: str = Query(None, description="Filter by genre/category")):
    books = content_manager.get_books()
    if category and category.lower() != "all":
        return [b for b in books if b.category and b.category.lower() == category.lower()]
    return books

@router.get("/books/{book_id}", response_model=Book, summary="Get book by id")
async def get_book(book_id: str):
    book = content_manager.get_book_by_id(book_id)
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    return book

@router.get("/photos", response_model=List[Photo], summary="Get design gallery photos")
async def get_photos():
    return content_manager.get_photos()

# --- Identity & Theme Endpoints ---

@router.get("/site-meta", response_model=SiteMeta, summary="Get author bio, quotes, and navigation")
async def get_site_meta():
    return content_manager.get_site_meta()

@router.get("/theme", response_model=ThemeConfig, summary="Get currently active theme tokens")
async def get_theme():
    return content_manager.get_active_theme()

@router.get("/themes", response_model=List[ThemeConfig], summary="Get all switchable theme palettes")
async def get_themes():
    return content_manager.get_available_themes()

@router.get("/themes/{theme_id}", response_model=ThemeConfig, summary="Get theme by id")
async def get_theme_by_id(theme_id: str):
    theme = content_manager.get_theme(theme_id)
    if not theme:
        raise HTTPException(status_code=404, detail="Theme not found")
    return theme

# --- GitHub Contributions Heatmap ---

@router.get("/contributions", summary="Last-year GitHub contribution calendar (cached 1h)")
async def get_contributions_route():
    data = await get_contributions()
    if not data:
        raise HTTPException(status_code=503, detail="Contribution data unavailable")
    return data

# --- Live PostgreSQL Endpoints (db.binghalib.dev / portfolio_db) ---

class MessageCreate(BaseModel):
    message: str
    email: Optional[str] = None
    article_id: Optional[str] = None

class CommentCreate(BaseModel):
    article_id: str
    comment_text: str
    author_name: Optional[str] = "Anonymous Reader"
    email: Optional[str] = None

class ReactionCreate(BaseModel):
    article_id: str
    reaction_type: str = "clap"

@router.get("/db-health", summary="Check PostgreSQL connection and live tables")
async def get_db_health():
    return await db_service.health()

@router.post("/messages", summary="Store contact/feedback message in portfolio_db")
async def create_message(payload: MessageCreate):
    if not payload.message or not payload.message.strip():
        raise HTTPException(status_code=400, detail="Message content cannot be empty.")
    record = await db_service.insert_message(payload.message, payload.email, payload.article_id)
    if not record:
        raise HTTPException(status_code=503, detail="Database unavailable")
    return {"success": True, "data": record}

@router.get("/comments/{article_id}", summary="Get approved comments for an article")
async def list_comments(article_id: str):
    return await db_service.get_approved_comments(article_id)

@router.post("/comments", summary="Submit a comment for moderation")
async def create_comment(payload: CommentCreate):
    if not payload.comment_text or not payload.comment_text.strip():
        raise HTTPException(status_code=400, detail="Comment cannot be empty.")
    record = await db_service.insert_comment(
        payload.article_id, payload.comment_text, payload.author_name, payload.email
    )
    if not record:
        raise HTTPException(status_code=503, detail="Database unavailable")
    return {"success": True, "data": record}

@router.get("/reactions/{article_id}", summary="Get reaction counts for an article")
async def list_reactions(article_id: str):
    return await db_service.get_reactions(article_id)

@router.post("/reactions", summary="Record a reaction for an article")
async def create_reaction(payload: ReactionCreate):
    totals = await db_service.add_reaction(payload.article_id, payload.reaction_type)
    return {"success": True, "totals": totals}

# --- Spotify Now Playing ---

@router.get("/now-playing", response_model=SpotifyTrack, summary="Get Spotify now playing track with dynamic accent color")
async def get_now_playing():
    return await spotify_service.get_now_playing()

# --- Automated Git-Ops & GitHub Webhook Revalidation Endpoint ---

@router.post("/revalidate", summary="On-demand cache revalidation endpoint for GitHub Actions / Git-Ops / Webhooks")
async def revalidate_content(
    request: Request,
    x_revalidate_token: Optional[str] = Header(None, alias="x-revalidate-token"),
    x_hub_signature_256: Optional[str] = Header(None, alias="x-hub-signature-256")
):
    """
    Webhook endpoint to reload content.
    Accepts:
      1. Simple header: `x-revalidate-token: <REVALIDATE_SECRET>` (e.g. from curl or GitHub Actions)
      2. Native GitHub Webhook signature: `x-hub-signature-256: sha256=...` (directly from Obsidian repo push webhook)
    """
    authorized = False

    # Check 1: Simple token
    if settings.REVALIDATE_SECRET and x_revalidate_token == settings.REVALIDATE_SECRET:
        authorized = True

    # Check 2: Native GitHub Webhook HMAC signature
    elif x_hub_signature_256 and settings.REVALIDATE_SECRET:
        body_bytes = await request.body()
        expected = "sha256=" + hmac.new(
            settings.REVALIDATE_SECRET.encode("utf-8"),
            body_bytes,
            hashlib.sha256
        ).hexdigest()
        if hmac.compare_digest(expected, x_hub_signature_256):
            authorized = True

    if not authorized and settings.REVALIDATE_SECRET:
        raise HTTPException(status_code=401, detail="Invalid revalidation token or webhook signature")

    try:
        await content_manager.reload_all()
        return {
            "status": "success",
            "message": "Content successfully reloaded and revalidated",
            "source": content_manager.get_source(),
            "pages": content_manager.get_all_page_slugs(),
            "projectsCount": len(content_manager.get_projects()),
            "articlesCount": len(content_manager.get_articles()),
            "booksCount": len(content_manager.get_books()),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Revalidation failed: {str(e)}")
