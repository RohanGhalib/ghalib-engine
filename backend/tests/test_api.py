import asyncio
import sys
from pathlib import Path

# Add backend to path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.services.content import content_manager
from app.services.spotify import spotify_service
from app.main import app
from fastapi.testclient import TestClient

def test_backend():
    print("==================================================")
    print("Testing Backend Services & Endpoints...")
    print("==================================================")

    # 1. Test Content Manager
    print("1. Content Manager Stats:")
    print(" - Pages:", content_manager.get_all_page_slugs())
    print(" - Projects Count:", len(content_manager.get_projects()))
    print(" - Articles Count:", len(content_manager.get_articles()))
    print(" - Books Count:", len(content_manager.get_books()))
    print(" - Photos Count:", len(content_manager.get_photos()))
    print(" - Active Theme:", content_manager.get_active_theme().name)

    assert len(content_manager.get_projects()) >= 5, "Projects count failed"
    assert len(content_manager.get_articles()) >= 3, "Articles count failed"
    assert len(content_manager.get_books()) >= 10, "Books count failed"
    assert content_manager.get_page("home") is not None, "Home page failed"

    # 2. Test Client HTTP Requests
    client = TestClient(app)

    print("\n2. Testing HTTP Endpoints:")
    endpoints = [
        "/",
        "/api/pages",
        "/api/pages/home",
        "/api/home",
        "/api/projects",
        "/api/articles",
        "/api/books",
        "/api/photos",
        "/api/site-meta",
        "/api/theme",
        "/api/themes",
        "/api/now-playing"
    ]

    for ep in endpoints:
        resp = client.get(ep)
        status = resp.status_code
        print(f" - GET {ep:20} -> Status {status}")
        assert status == 200, f"Endpoint {ep} failed with {status}: {resp.text}"

    # 3. Test Revalidation
    print("\n3. Testing Webhook Revalidation Endpoint:")
    reval_resp = client.post("/api/revalidate", headers={"x-revalidate-token": "ghalib-gitops-secret-2026"})
    print(" - POST /api/revalidate -> Status", reval_resp.status_code)
    assert reval_resp.status_code == 200, f"Revalidate failed: {reval_resp.text}"
    print(" - Revalidate Response:", reval_resp.json())

    # 4. Verify /api/home SDUI payload structure
    home_data = client.get("/api/home").json()
    print("\n4. Verified /api/home SDUI Structure:")
    print(f" - Theme: {home_data.get('theme')}")
    print(f" - Blocks Count: {len(home_data.get('blocks', []))}")
    for idx, b in enumerate(home_data.get('blocks', [])):
        print(f"    Block {idx+1}: id={b['id']} | type={b['type']}")

    print("\nALL BACKEND TESTS PASSED SUCCESSFULLY! 🚀")

if __name__ == "__main__":
    test_backend()
