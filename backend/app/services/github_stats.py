import logging
import time
from typing import Any, Dict, Optional

import httpx

from app.core.config import settings

logger = logging.getLogger("github_stats")

_QUERY = """
query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount } }
      }
    }
  }
}
"""

_CACHE_TTL = 60 * 60  # 1 hour
_cache: Dict[str, Any] = {"data": None, "ts": 0.0}


async def get_contributions() -> Optional[Dict[str, Any]]:
    """
    Returns the last-year contribution calendar for GITHUB_USERNAME.
    Cached in memory for an hour; serves stale data if GitHub is unreachable.
    """
    now = time.time()
    if _cache["data"] and now - _cache["ts"] < _CACHE_TTL:
        return _cache["data"]

    if not settings.GITHUB_TOKEN:
        return _cache["data"]

    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.post(
                "https://api.github.com/graphql",
                json={"query": _QUERY, "variables": {"login": settings.GITHUB_USERNAME}},
                headers={
                    "Authorization": f"bearer {settings.GITHUB_TOKEN}",
                    "User-Agent": "binghalib.dev",
                },
            )
            resp.raise_for_status()
            calendar = resp.json()["data"]["user"]["contributionsCollection"]["contributionCalendar"]

        payload = {
            "username": settings.GITHUB_USERNAME,
            "total": calendar["totalContributions"],
            "weeks": [
                [{"date": d["date"], "count": d["contributionCount"]} for d in week["contributionDays"]]
                for week in calendar["weeks"]
            ],
        }
        _cache.update(data=payload, ts=now)
        return payload
    except Exception as e:  # network / auth / schema errors
        logger.warning(f"Could not fetch GitHub contributions: {e}")
        return _cache["data"]
