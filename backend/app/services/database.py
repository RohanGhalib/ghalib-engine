import json
import logging
from typing import Any, Dict, List, Optional
import asyncpg

from app.core.config import settings

logger = logging.getLogger("database")


class DatabaseService:
    """Asyncpg connection pool manager for live portfolio tables in PostgreSQL."""

    def __init__(self):
        self._pool: Optional[asyncpg.Pool] = None

    async def connect(self) -> None:
        if self._pool or not settings.DATABASE_URL:
            return
        try:
            self._pool = await asyncpg.create_pool(
                dsn=settings.DATABASE_URL,
                min_size=1,
                max_size=5,
                command_timeout=10.0,
            )
            logger.info("Connected to PostgreSQL (portfolio_db).")
        except Exception as e:
            logger.warning(f"PostgreSQL connection unavailable: {e}")
            self._pool = None

    async def disconnect(self) -> None:
        if self._pool:
            await self._pool.close()
            self._pool = None

    async def _ensure_pool(self) -> Optional[asyncpg.Pool]:
        if not self._pool and settings.DATABASE_URL:
            await self.connect()
        return self._pool

    async def health(self) -> Dict[str, Any]:
        pool = await self._ensure_pool()
        if not pool:
            return {"connected": False}
        try:
            async with pool.acquire() as conn:
                tables = await conn.fetch(
                    "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename"
                )
                return {"connected": True, "tables": [r["tablename"] for r in tables]}
        except Exception as e:
            return {"connected": False, "error": str(e)}

    async def insert_message(
        self, message: str, email: Optional[str] = None, article_id: Optional[str] = None
    ) -> Optional[Dict[str, Any]]:
        pool = await self._ensure_pool()
        if not pool:
            return None
        async with pool.acquire() as conn:
            row = await conn.fetchrow(
                """
                INSERT INTO public.messages (message, email, article_id)
                VALUES ($1, $2, $3)
                RETURNING id::text, message, email, article_id, created_at
                """,
                message.strip(),
                email.strip() if email and email.strip() else None,
                article_id,
            )
            return dict(row) if row else None

    async def get_approved_comments(self, article_id: str) -> List[Dict[str, Any]]:
        pool = await self._ensure_pool()
        if not pool:
            return []
        async with pool.acquire() as conn:
            rows = await conn.fetch(
                """
                SELECT id::text, article_id, author_name, comment_text, created_at
                FROM public.comments
                WHERE article_id = $1 AND is_approved = TRUE
                ORDER BY created_at DESC
                """,
                article_id,
            )
            return [dict(r) for r in rows]

    async def insert_comment(
        self,
        article_id: str,
        comment_text: str,
        author_name: Optional[str] = None,
        email: Optional[str] = None,
    ) -> Optional[Dict[str, Any]]:
        pool = await self._ensure_pool()
        if not pool:
            return None
        async with pool.acquire() as conn:
            row = await conn.fetchrow(
                """
                INSERT INTO public.comments (article_id, author_name, email, comment_text)
                VALUES ($1, $2, $3, $4)
                RETURNING id::text, article_id, author_name, comment_text, is_approved, created_at
                """,
                article_id,
                (author_name or "Anonymous Reader").strip(),
                email.strip() if email and email.strip() else None,
                comment_text.strip(),
            )
            return dict(row) if row else None

    async def get_reactions(self, article_id: str) -> Dict[str, int]:
        pool = await self._ensure_pool()
        if not pool:
            return {}
        async with pool.acquire() as conn:
            rows = await conn.fetch(
                """
                SELECT reaction_type, SUM(count)::int AS total
                FROM public.reactions
                WHERE article_id = $1
                GROUP BY reaction_type
                """,
                article_id,
            )
            return {r["reaction_type"]: r["total"] for r in rows}

    async def add_reaction(self, article_id: str, reaction_type: str = "clap") -> Dict[str, int]:
        pool = await self._ensure_pool()
        if not pool:
            return {}
        async with pool.acquire() as conn:
            await conn.execute(
                """
                INSERT INTO public.reactions (article_id, reaction_type, count)
                VALUES ($1, $2, 1)
                """,
                article_id,
                reaction_type,
            )
        return await self.get_reactions(article_id)

    async def get_setting(self, key: str) -> Optional[Any]:
        pool = await self._ensure_pool()
        if not pool:
            return None
        try:
            async with pool.acquire() as conn:
                val = await conn.fetchval(
                    "SELECT value FROM public.settings WHERE key = $1", key
                )
                if isinstance(val, str):
                    return json.loads(val)
                return val
        except Exception as e:
            logger.warning(f"Failed reading setting {key}: {e}")
            return None

    async def upsert_setting(self, key: str, value: Any) -> None:
        pool = await self._ensure_pool()
        if not pool:
            return
        try:
            async with pool.acquire() as conn:
                await conn.execute(
                    """
                    INSERT INTO public.settings (key, value, updated_at)
                    VALUES ($1, $2::jsonb, NOW())
                    ON CONFLICT (key) DO UPDATE
                    SET value = EXCLUDED.value, updated_at = NOW()
                    """,
                    key,
                    json.dumps(value),
                )
        except Exception as e:
            logger.warning(f"Failed writing setting {key}: {e}")


db_service = DatabaseService()
