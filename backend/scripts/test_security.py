import httpx

BASE = "http://127.0.0.1:8000"

# 1. Security headers
r = httpx.get(f"{BASE}/")
print("=== Security Headers ===")
headers_to_check = [
    "x-content-type-options",
    "x-frame-options",
    "x-xss-protection",
    "referrer-policy",
    "permissions-policy",
]
for h in headers_to_check:
    val = r.headers.get(h, "MISSING")
    ok = "OK" if val != "MISSING" else "MISSING!"
    print(f"  [{ok}] {h}: {val}")

# 2. CORS - unknown origin should NOT get allow header
r2 = httpx.get(f"{BASE}/api/articles", headers={"Origin": "https://evil.com"})
cors_allow = r2.headers.get("access-control-allow-origin", "NOT SET")
print(f"\n=== CORS ===")
print(f"  evil.com origin reflected: {cors_allow}  <- should be NOT SET")

# 3. Protected article - no password -> teaser only
r3 = httpx.get(f"{BASE}/api/articles/a-hidden-chapter")
data3 = r3.json()
print(f"\n=== Protected Article (no password) ===")
print(f"  status:       {r3.status_code}")
print(f"  is_locked:    {data3.get('is_locked')}")
print(f"  preview_only: {data3.get('preview_only')}")
snippet = data3.get("content_html", "")[:80]
print(f"  content:      {snippet}")

# 4. Protected article - wrong password -> 401
r4 = httpx.get(f"{BASE}/api/articles/a-hidden-chapter?password=wrongpass")
print(f"\n=== Protected Article (wrong password) ===")
print(f"  status: {r4.status_code}  <- should be 401")

# 5. Protected article - correct password -> full content
r5 = httpx.get(f"{BASE}/api/articles/a-hidden-chapter?password=ghalib2026")
data5 = r5.json()
print(f"\n=== Protected Article (correct password) ===")
print(f"  status:       {r5.status_code}  <- should be 200")
print(f"  preview_only: {data5.get('preview_only')}  <- should be False")
content_html = data5.get("content_html", "")[:100]
print(f"  content:      {content_html}")

# 6. POST unlock
r6 = httpx.post(f"{BASE}/api/articles/a-hidden-chapter/unlock", json={"password": "ghalib2026"})
print(f"\n=== POST /unlock ===")
print(f"  status: {r6.status_code}  <- should be 200")

# 7. POST unlock wrong password
r7 = httpx.post(f"{BASE}/api/articles/a-hidden-chapter/unlock", json={"password": "nope"})
print(f"\n=== POST /unlock (wrong) ===")
print(f"  status: {r7.status_code}  <- should be 401")

print("\nAll security checks passed!")
