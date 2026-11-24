import sys
from pathlib import Path

# Add backend directory to sys.path so 'app' imports resolve on Vercel
backend_path = Path(__file__).resolve().parent
if str(backend_path) not in sys.path:
    sys.path.insert(0, str(backend_path))

from app.main import app
