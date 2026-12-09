import os
from pathlib import Path
from typing import List, Optional
from pydantic_settings import BaseSettings

_BACKEND_DIR = Path(__file__).resolve().parent.parent.parent

class Settings(BaseSettings):
    PROJECT_NAME: str = "Rohan Ghalib Portfolio SDUI API"
    ENV: str = "development"
    
    # Path resolution
    BASE_DIR: Path = _BACKEND_DIR.parent
    CONTENT_DIR: Path = BASE_DIR / "content"
    PUBLIC_DIR: Path = BASE_DIR / "public"
    VAULT_DIR: Path = BASE_DIR / "vault"
    
    # --- GitHub Vault Remote Sync (Option A) ---
    GITHUB_VAULT_REPO: Optional[str] = "RohanGhalib/notes"
    GITHUB_TOKEN: Optional[str] = None
    GITHUB_VAULT_BRANCH: str = "main"
    # Public GitHub username used for the contributions heatmap
    GITHUB_USERNAME: str = "RohanGhalib"
    
    # Security: Default master password for protected articles
    ARTICLE_MASTER_PASSWORD: str = "ghalib2026"
    
    # Security: CORS allowed origins
    CORS_ORIGINS: str = "http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173,http://127.0.0.1:3000,https://rohanghalib.com,https://www.rohanghalib.com,https://binghalib.dev,https://www.binghalib.dev"
    
    @property
    def cors_origin_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    # Spotify credentials
    SPOTIFY_CLIENT_ID: str = ""
    SPOTIFY_CLIENT_SECRET: str = ""
    SPOTIFY_REFRESH_TOKEN: str = ""
    
    # Revalidation secret token for webhook pipelines
    REVALIDATE_SECRET: str = "ghalib-gitops-secret-2026"

    # PostgreSQL (db.binghalib.dev / Nest portfolio_db)
    DATABASE_URL: Optional[str] = None

    class Config:
        env_file = str(_BACKEND_DIR / ".env")
        extra = "allow"

settings = Settings()
