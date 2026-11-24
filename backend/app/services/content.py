import json
import logging
from pathlib import Path
from typing import Any, Dict, List, Optional
import frontmatter
import markdown

from app.core.config import settings
from app.schemas.models import (
    PageData,
    Project,
    Article,
    Book,
    Photo,
    ThemeConfig,
    SiteMeta
)
from app.services.github_vault import github_vault_loader

logger = logging.getLogger("content_manager")

class ContentManager:
    """
    In-memory cached Git-Ops content manager.
    Syncs automatically with GitHub repository (RohanGhalib/notes) and loads in milliseconds.
    """
    def __init__(self, content_dir: Path = settings.CONTENT_DIR, vault_dir: Path = settings.VAULT_DIR):
        self.content_dir = content_dir
        self.vault_dir = vault_dir
        self._cache: Dict[str, Any] = {}
        self._article_passwords: Dict[str, str] = {}
        self.reload_all_sync()

    def _read_json(self, file_path: Path) -> Any:
        if not file_path.exists():
            raise FileNotFoundError(f"Content file not found: {file_path}")
        with open(file_path, "r", encoding="utf-8") as f:
            return json.load(f)

    def reload_common_content(self):
        """Loads non-vault content: site-meta, themes, books, photos, pages."""
        # 1. Site Metadata
        site_meta_path = self.content_dir / "site-meta.json"
        if site_meta_path.exists():
            data = self._read_json(site_meta_path)
            self._cache["site_meta"] = SiteMeta(**data)

        # 2. Theme Configuration
        theme_ref_path = self.content_dir / "theme.json"
        active_theme_id = "urdu-editorial"
        if theme_ref_path.exists():
            theme_ref = self._read_json(theme_ref_path)
            active_theme_id = theme_ref.get("activeTheme", "urdu-editorial")

        active_theme_file = self.content_dir / "themes" / f"{active_theme_id}.json"
        if active_theme_file.exists():
            theme_data = self._read_json(active_theme_file)
            self._cache["active_theme"] = ThemeConfig(**theme_data)

        themes_dir = self.content_dir / "themes"
        available_themes: Dict[str, ThemeConfig] = {}
        if themes_dir.exists():
            for t_file in themes_dir.glob("*.json"):
                t_data = self._read_json(t_file)
                available_themes[t_file.stem] = ThemeConfig(**t_data)
        self._cache["available_themes"] = available_themes

        # 3. Books
        books_file = self.content_dir / "books.json"
        if books_file.exists():
            b_data = self._read_json(books_file)
            self._cache["books"] = [Book(**b) for b in b_data]
        else:
            self._cache["books"] = []

        # 4. Photos
        photos_file = self.content_dir / "photos.json"
        if photos_file.exists():
            ph_data = self._read_json(photos_file)
            self._cache["photos"] = [Photo(**ph) for ph in ph_data]
        else:
            self._cache["photos"] = []

        # 5. SDUI Pages
        pages_dir = self.content_dir / "pages"
        pages_map: Dict[str, PageData] = {}
        if pages_dir.exists():
            for page_file in pages_dir.glob("*.json"):
                slug = page_file.stem
                page_raw = self._read_json(page_file)
                pages_map[slug] = PageData(**page_raw)
        self._cache["pages"] = pages_map

    def reload_all_sync(self):
        """Synchronously reloads all content and vault files."""
        self._cache.clear()
        self._article_passwords.clear()
        self.reload_common_content()
        articles, passwords, projects = github_vault_loader.load_vault()
        self._cache["articles_full"] = articles
        self._article_passwords = passwords
        self._cache["projects"] = projects
        self._cache["source"] = f"git_sync:{settings.GITHUB_VAULT_REPO}"
        logger.info(f"Loaded {len(articles)} articles and {len(projects)} projects.")

    async def reload_all(self):
        """Asynchronous wrapper for reload_all_sync."""
        self.reload_all_sync()

    # --- Query Getters ---

    def get_source(self) -> str:
        return self._cache.get("source", "local_vault")

    def get_site_meta(self) -> SiteMeta:
        return self._cache.get("site_meta")

    def get_active_theme(self) -> ThemeConfig:
        return self._cache.get("active_theme")

    def get_theme(self, theme_id: str) -> Optional[ThemeConfig]:
        return self._cache.get("available_themes", {}).get(theme_id)

    def get_available_themes(self) -> List[ThemeConfig]:
        return list(self._cache.get("available_themes", {}).values())

    def get_projects(self) -> List[Project]:
        return self._cache.get("projects", [])

    def get_project_by_id(self, project_id: str) -> Optional[Project]:
        for p in self.get_projects():
            if p.id == project_id:
                return p
        return None

    def get_articles(self) -> List[Article]:
        articles = list(self._cache.get("articles_full", {}).values())
        sanitized = []
        for a in articles:
            if a.is_locked:
                sanitized.append(a.model_copy(update={
                    "content_markdown": "",
                    "content_html": "<p><em>🔒 This article is password protected. Enter the password to read.</em></p>",
                    "preview_only": True
                }))
            else:
                sanitized.append(a)
        sanitized.sort(key=lambda x: str(x.published_at or ""), reverse=True)
        return sanitized

    def get_article_by_id(self, article_id: str, password: Optional[str] = None) -> Optional[Article]:
        article = self._cache.get("articles_full", {}).get(article_id)
        if not article:
            return None

        if not article.is_locked:
            return article

        required_pw = self._article_passwords.get(article_id, settings.ARTICLE_MASTER_PASSWORD)
        if password and password.strip() == required_pw:
            return article.model_copy(update={"preview_only": False})

        return article.model_copy(update={
            "content_markdown": "",
            "content_html": "<p><em>🔒 This article is password protected. Enter the password to read.</em></p>",
            "preview_only": True
        })

    def verify_article_password(self, article_id: str, password: str) -> bool:
        required_pw = self._article_passwords.get(article_id, settings.ARTICLE_MASTER_PASSWORD)
        return bool(password and password.strip() == required_pw)

    def get_books(self) -> List[Book]:
        return self._cache.get("books", [])

    def get_book_by_id(self, book_id: str) -> Optional[Book]:
        for b in self.get_books():
            if b.id == book_id:
                return b
        return None

    def get_photos(self) -> List[Photo]:
        return self._cache.get("photos", [])

    def get_page(self, slug: str) -> Optional[PageData]:
        normalized = slug.strip("/").lower()
        if not normalized or normalized == "index":
            normalized = "home"
        return self._cache.get("pages", {}).get(normalized)

    def get_all_page_slugs(self) -> List[str]:
        return list(self._cache.get("pages", {}).keys())

content_manager = ContentManager()
