import base64
import logging
import subprocess
from pathlib import Path
from typing import Dict, List, Optional, Tuple
import frontmatter
import markdown

from app.core.config import settings
from app.schemas.models import Article, Project

logger = logging.getLogger("github_vault_loader")

class GitHubVaultLoader:
    def __init__(self):
        self.repo = settings.GITHUB_VAULT_REPO
        self.token = settings.GITHUB_TOKEN
        self.branch = settings.GITHUB_VAULT_BRANCH
        self.vault_dir = settings.VAULT_DIR

    @property
    def is_configured(self) -> bool:
        return bool(self.repo)

    def _compile_markdown(self, md_text: str) -> str:
        return markdown.markdown(
            md_text,
            extensions=["extra", "codehilite", "toc", "nl2br", "sane_lists"]
        )

    def sync_from_git(self) -> bool:
        if not (self.vault_dir / ".git").exists():
            return False
        try:
            res = subprocess.run(
                ["git", "pull", "--ff-only"],
                cwd=str(self.vault_dir),
                capture_output=True,
                text=True,
                timeout=10.0
            )
            return res.returncode == 0
        except Exception as e:
            logger.warning(f"Git pull failed: {e}")
            return False

    def load_vault(self) -> Tuple[Dict[str, Article], Dict[str, str], List[Project]]:
        self.sync_from_git()

        articles_full: Dict[str, Article] = {}
        article_passwords: Dict[str, str] = {}
        projects: List[Project] = []

        # Directories to scan for articles (both public essays and cloud private notes)
        scan_dirs = [
            (self.vault_dir / "essays", False),
            (self.vault_dir / "private", True)
        ]

        for folder, default_locked in scan_dirs:
            if not folder.exists():
                continue
            for a_file in folder.glob("*.md"):
                if a_file.name.lower() in ("readme.md", "license.md"):
                    continue
                try:
                    post = frontmatter.load(a_file)
                    metadata = post.metadata
                    
                    aid = metadata.get("id", a_file.stem)
                    title = metadata.get("title", a_file.stem.replace("-", " ").title())
                    desc = metadata.get("description", "")
                    published_at = metadata.get("published_at")
                    spotify_id = metadata.get("spotify_track_id")
                    audio_url = metadata.get("audio_url")
                    is_urdu = metadata.get("is_urdu", False)
                    tags = metadata.get("tags", [])
                    stickers = metadata.get("stickers", [])

                    # Security / Password detection:
                    # Notes in /private/ or marked protected: true / password: "..." are password locked
                    is_locked = default_locked or metadata.get("protected", False) or bool(metadata.get("password"))
                    
                    article_pw = metadata.get("password")
                    if article_pw:
                        article_passwords[aid] = str(article_pw).strip()
                    elif is_locked:
                        article_passwords[aid] = settings.ARTICLE_MASTER_PASSWORD

                    body_md = post.content.strip()
                    body_html = self._compile_markdown(body_md)

                    articles_full[aid] = Article(
                        id=aid,
                        title=title,
                        description=desc,
                        content_markdown=body_md,
                        content_html=body_html,
                        published_at=published_at,
                        spotify_track_id=spotify_id,
                        audio_url=audio_url,
                        stickers_json=stickers,
                        is_urdu=is_urdu,
                        is_locked=is_locked,
                        preview_only=False,
                        tags=tags
                    )
                except Exception as e:
                    logger.error(f"Error parsing article {a_file.name}: {e}")

        # Load projects/
        vault_projects_dir = self.vault_dir / "projects"
        if vault_projects_dir.exists():
            for p_file in vault_projects_dir.glob("*.md"):
                if p_file.name.lower() in ("readme.md", "license.md"):
                    continue
                try:
                    post = frontmatter.load(p_file)
                    metadata = post.metadata
                    pid = metadata.get("id", p_file.stem)
                    title = metadata.get("title", p_file.stem)
                    desc = metadata.get("description", "")
                    url = metadata.get("url", "#")
                    github_url = metadata.get("github_url")
                    tags = metadata.get("tags", [])
                    category = metadata.get("category", "software")
                    size = metadata.get("size", "small")
                    cover_image = metadata.get("cover_image")
                    year = str(metadata.get("year")) if metadata.get("year") else None
                    role = metadata.get("role")
                    stats = metadata.get("stats")
                    bg_class = metadata.get("bg_class") or metadata.get("bgClass")
                    accent_color = metadata.get("accent_color") or metadata.get("accentColor")
                    featured = metadata.get("featured", True)
                    order = metadata.get("order", 0)

                    body_md = post.content.strip()
                    body_html = self._compile_markdown(body_md)

                    projects.append(Project(
                        id=pid,
                        title=title,
                        description=desc,
                        url=url,
                        github_url=github_url,
                        tags=tags,
                        category=category,
                        size=size,
                        cover_image=cover_image,
                        year=year,
                        role=role,
                        stats=stats,
                        bgClass=bg_class,
                        accentColor=accent_color,
                        featured=featured,
                        order=order,
                        content_markdown=body_md,
                        content_html=body_html
                    ))
                except Exception as e:
                    logger.error(f"Error parsing project {p_file.name}: {e}")

            projects.sort(key=lambda x: (not x.featured, x.order or 0))

        return articles_full, article_passwords, projects

github_vault_loader = GitHubVaultLoader()
