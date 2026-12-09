from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field

# --- Base Block & SDUI Page Schemas ---

class Block(BaseModel):
    id: str = Field(..., description="Unique block identifier")
    type: str = Field(..., description="Block component type e.g. hero, about-bio, project-grid")
    props: Dict[str, Any] = Field(default_factory=dict, description="Block configuration properties")

class PageMeta(BaseModel):
    title: str
    description: str
    ogImage: Optional[str] = None

class PageData(BaseModel):
    theme: str = Field(default="urdu-editorial", description="Theme identifier for this page")
    meta: PageMeta
    blocks: List[Block] = Field(default_factory=list, description="Ordered SDUI blocks")

# --- Domain Data Models ---

class Project(BaseModel):
    id: str
    title: str
    description: str
    url: str = "#"
    github_url: Optional[str] = None
    tags: List[str] = Field(default_factory=list)
    category: str = Field(default="software", description="event | software | community | experiment")
    size: str = Field(default="small", description="large | small for Bento grid")
    cover_image: Optional[str] = None
    year: Optional[str] = None
    role: Optional[str] = None
    stats: Optional[str] = None
    bgClass: Optional[str] = Field(None, alias="bg_class")
    accentColor: Optional[str] = Field(None, alias="accent_color")
    featured: Optional[bool] = True
    order: Optional[int] = 0
    content_markdown: Optional[str] = None
    content_html: Optional[str] = None

    class Config:
        populate_by_name = True

class Article(BaseModel):
    id: str
    title: str
    description: str
    content_markdown: str = ""
    content_html: str = ""
    published_at: Optional[Any] = None
    spotify_track_id: Optional[str] = None
    audio_url: Optional[str] = None
    stickers_json: Optional[Any] = None
    is_urdu: Optional[bool] = False
    is_locked: bool = Field(default=False, description="True if article is password protected")
    preview_only: bool = Field(default=False, description="True if only teaser is returned because password is required")
    tags: List[str] = Field(default_factory=list)

class Book(BaseModel):
    id: str
    title: str
    spineTitle: Optional[str] = None
    author: str
    shortAuthor: Optional[str] = None
    category: Optional[str] = None
    spotlight: Optional[bool] = False
    status: Optional[str] = None
    year: Optional[str] = None
    rating: Optional[float] = None
    quote: Optional[str] = None
    notes: Optional[str] = None
    coverUrl: Optional[str] = None
    spineUrl: Optional[str] = None
    spineColor: Optional[str] = None
    spineTextColor: Optional[str] = None
    spineWidth: Optional[str] = None
    accentBg: Optional[str] = None

class Photo(BaseModel):
    src: str
    title: str
    tags: Optional[List[str]] = Field(default_factory=list)

class ThemeColors(BaseModel):
    background: str
    foreground: str
    primary: str
    secondary: str
    accent: str
    cardBg: str
    cardBorder: str
    borderColor: str
    muted: Optional[str] = None
    elevated: Optional[str] = None

class ThemeFonts(BaseModel):
    body: str
    heading: str
    mono: Optional[str] = None

class ThemeDecorations(BaseModel):
    backgroundImage: Optional[str] = None
    backgroundOpacity: Optional[float] = 0.4
    backgroundBlur: Optional[str] = "8px"

class ThemeConfig(BaseModel):
    id: str
    name: str
    mode: str = "light"
    colors: ThemeColors
    fonts: ThemeFonts
    decorations: Optional[ThemeDecorations] = None

class SiteMetaBioLayer(BaseModel):
    layer: int
    title: str
    text: str

class SiteMetaSocial(BaseModel):
    platform: str
    url: str

class SiteMetaNavigation(BaseModel):
    label: str
    path: str

class SiteMeta(BaseModel):
    name: str
    role: Optional[str] = None
    location: Optional[str] = None
    avatar: Optional[str] = None
    bio: Optional[str] = None
    timezone: str = "Asia/Karachi"
    timezoneLabel: str = "PKT"
    email: Optional[str] = None
    bioLayers: List[SiteMetaBioLayer] = Field(default_factory=list)
    skills: List[str] = Field(default_factory=list)
    socials: List[SiteMetaSocial] = Field(default_factory=list)
    navigation: List[SiteMetaNavigation] = Field(default_factory=list)

# --- Spotify Now Playing ---

class SpotifyTrack(BaseModel):
    isPlaying: bool
    wasListening: bool = False
    title: Optional[str] = None
    artist: Optional[str] = None
    album: Optional[str] = None
    albumImageUrl: Optional[str] = None
    songUrl: Optional[str] = None
    progressMs: Optional[int] = 0
    durationMs: Optional[int] = 0
    accentColor: Optional[str] = "#810100"
    error: Optional[str] = None
