# Rohan Ghalib Portfolio - SDUI Backend

Ultra-fast, Git-Ops driven Headless Portfolio & Server-Driven UI (SDUI) API built with **Python 3.14 + FastAPI + Pydantic**.

## Architecture & Features
- **Server-Driven UI (SDUI):** Dynamic block engine (`/api/home`, `/api/pages/{slug}`) configuring components, ordering, and theme tokens on the fly.
- **Git-Ops Driven:** All content lives in structured JSON files (`/content/`). No admin panel or write-auth UI needed. Commit changes to JSON and they reflect immediately.
- **On-Demand Webhook Revalidation (`/api/revalidate`):** Purges in-memory content cache and reloads without restarting the process.
- **Spotify Integration (`/api/now-playing`):** Real-time track detection with dynamic album art accent color extraction using Pillow and HSL scoring.
- **Vercel & Multi-cloud Ready:** Compatible with Vercel Serverless Python, Railway, Render, or Fly.io.

## Quickstart

### 1. Install Dependencies
```bash
pip install -r requirements.txt
```

### 2. Run Local Development Server
```bash
uvicorn app.main:app --reload --port 8000
```
Open [http://localhost:8000/docs](http://localhost:8000/docs) for the interactive Swagger API documentation.

## Core Endpoints
- `GET /api/home` - SDUI page blocks for the Home view
- `GET /api/pages` - List of all registered page slugs (`home`, `projects`, `articles`, `bookshelf`, `design`)
- `GET /api/pages/{slug}` - SDUI layout and blocks for any page
- `GET /api/projects` - Structured portfolio projects with tag filtering
- `GET /api/articles` - Essays & writings with Nastaliq / Urdu support
- `GET /api/books` - Formative books for the 3D interactive bookshelf
- `GET /api/photos` - Design gallery photographs and specimens
- `GET /api/theme` - Active theme tokens (Urdu Editorial, Noir, Cotton Minimal)
- `GET /api/now-playing` - Live Spotify player state + album color
- `POST /api/revalidate` - Webhook cache invalidation (requires `x-revalidate-token` header)
