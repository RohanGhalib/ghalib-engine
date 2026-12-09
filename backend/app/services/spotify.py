import base64
import logging
import time
from typing import Optional
import httpx

from app.core.config import settings
from app.schemas.models import SpotifyTrack
from app.services.color import extract_accent_color
from app.services.database import db_service

logger = logging.getLogger("spotify_service")

class SpotifyService:
    TOKEN_ENDPOINT = "https://accounts.spotify.com/api/token"
    NOW_PLAYING_ENDPOINT = "https://api.spotify.com/v1/me/player/currently-playing?market=from_token"

    def __init__(self):
        self._cached_access_token: Optional[str] = None
        self._token_expires_at: float = 0.0
        
        # In-memory song cache to prevent Spotify rate limiting
        self._cached_track: Optional[SpotifyTrack] = None
        self._last_fetched_time: float = 0.0
        self._cache_ttl: float = 5.0  # 5 seconds TTL

    def _get_auth_header(self) -> str:
        client_id = settings.SPOTIFY_CLIENT_ID
        client_secret = settings.SPOTIFY_CLIENT_SECRET
        auth_str = f"{client_id}:{client_secret}"
        b64_auth = base64.b64encode(auth_str.encode("utf-8")).decode("utf-8")
        return f"Basic {b64_auth}"

    async def get_access_token(self, client: httpx.AsyncClient) -> Optional[str]:
        now = time.time()
        if self._cached_access_token and now < self._token_expires_at:
            return self._cached_access_token

        if not (settings.SPOTIFY_CLIENT_ID and settings.SPOTIFY_CLIENT_SECRET and settings.SPOTIFY_REFRESH_TOKEN):
            return None

        try:
            response = await client.post(
                self.TOKEN_ENDPOINT,
                headers={
                    "Authorization": self._get_auth_header(),
                    "Content-Type": "application/x-www-form-urlencoded",
                },
                data={
                    "grant_type": "refresh_token",
                    "refresh_token": settings.SPOTIFY_REFRESH_TOKEN,
                },
                timeout=5.0
            )

            if response.status_code != 200:
                logger.error(f"Failed to fetch Spotify token: {response.text}")
                return None

            data = response.json()
            self._cached_access_token = data.get("access_token")
            expires_in = data.get("expires_in", 3600)
            self._token_expires_at = now + (expires_in - 60)
            return self._cached_access_token
        except Exception as e:
            logger.error(f"Spotify token exception: {e}")
            return None

    async def get_now_playing(self) -> SpotifyTrack:
        now = time.time()

        # Check if local cache is still fresh
        if self._cached_track and (now - self._last_fetched_time) < self._cache_ttl:
            elapsed_ms = int((now - self._last_fetched_time) * 1000)
            adjusted_progress = self._cached_track.progressMs
            if self._cached_track.isPlaying and self._cached_track.durationMs:
                adjusted_progress = min(
                    (self._cached_track.progressMs or 0) + elapsed_ms,
                    self._cached_track.durationMs
                )
            
            return self._cached_track.model_copy(update={"progressMs": adjusted_progress})

        # Fallback dummy track if credentials are not configured
        if not (settings.SPOTIFY_CLIENT_ID and settings.SPOTIFY_CLIENT_SECRET and settings.SPOTIFY_REFRESH_TOKEN):
            fallback = SpotifyTrack(
                isPlaying=False,
                wasListening=True,
                title="Sajni",
                artist="Jal The Band",
                album="Aadat",
                albumImageUrl="/sajnicover.png",
                songUrl="https://open.spotify.com",
                progressMs=120000,
                durationMs=245000,
                accentColor="#810100"
            )
            self._cached_track = fallback
            self._last_fetched_time = now
            return fallback

        async with httpx.AsyncClient() as client:
            token = await self.get_access_token(client)
            if not token:
                return SpotifyTrack(isPlaying=False, wasListening=False, error="Invalid credentials")

            try:
                response = await client.get(
                    self.NOW_PLAYING_ENDPOINT,
                    headers={"Authorization": f"Bearer {token}"},
                    timeout=5.0
                )

                if response.status_code in (204, 202) or response.status_code >= 400:
                    last_db = await db_service.get_setting("last_played_song")
                    if last_db and isinstance(last_db, dict):
                        track = SpotifyTrack(
                            isPlaying=False,
                            wasListening=True,
                            title=last_db.get("title"),
                            artist=last_db.get("artist"),
                            album=last_db.get("album"),
                            albumImageUrl=last_db.get("albumImageUrl") or "/sajnicover.png",
                            songUrl=last_db.get("songUrl"),
                            durationMs=last_db.get("durationMs") or 0,
                            accentColor=last_db.get("accentColor") or "#810100",
                        )
                    else:
                        track = SpotifyTrack(
                            isPlaying=False,
                            wasListening=bool(self._cached_track and self._cached_track.title),
                            title=self._cached_track.title if self._cached_track else None,
                            artist=self._cached_track.artist if self._cached_track else None,
                            album=self._cached_track.album if self._cached_track else None,
                            albumImageUrl=self._cached_track.albumImageUrl if self._cached_track else "/sajnicover.png",
                            songUrl=self._cached_track.songUrl if self._cached_track else None,
                            accentColor=self._cached_track.accentColor if self._cached_track else "#810100",
                        )
                    self._cached_track = track
                    self._last_fetched_time = now
                    return track

                data = response.json()
                if not data or not data.get("item"):
                    track = SpotifyTrack(isPlaying=False, wasListening=False)
                    self._cached_track = track
                    self._last_fetched_time = now
                    return track

                item = data["item"]
                artists = ", ".join([a.get("name", "") for a in item.get("artists", [])])
                album_data = item.get("album", {})
                album_images = album_data.get("images", [])
                image_url = album_images[0].get("url") if album_images else "/sajnicover.png"
                accent_color = await extract_accent_color(image_url, client)

                track = SpotifyTrack(
                    isPlaying=data.get("is_playing", False),
                    wasListening=True,
                    title=item.get("name"),
                    artist=artists,
                    album=album_data.get("name"),
                    albumImageUrl=image_url,
                    songUrl=item.get("external_urls", {}).get("spotify"),
                    progressMs=data.get("progress_ms", 0),
                    durationMs=item.get("duration_ms", 0),
                    accentColor=accent_color
                )
                track_changed = (
                    not self._cached_track
                    or self._cached_track.title != track.title
                    or self._cached_track.artist != track.artist
                )
                if track_changed and track.title:
                    await db_service.upsert_setting(
                        "last_played_song",
                        {
                            "title": track.title,
                            "artist": track.artist,
                            "album": track.album,
                            "albumImageUrl": track.albumImageUrl,
                            "songUrl": track.songUrl,
                            "durationMs": track.durationMs,
                            "accentColor": track.accentColor,
                        },
                    )
                self._cached_track = track
                self._last_fetched_time = now
                return track

            except Exception as e:
                logger.error(f"Error fetching current playing song: {e}")
                return SpotifyTrack(isPlaying=False, wasListening=False, error=str(e))

spotify_service = SpotifyService()
