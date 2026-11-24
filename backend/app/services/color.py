import colorsys
import io
import logging
from typing import Tuple, Optional
from PIL import Image
import httpx

logger = logging.getLogger("color_extractor")

def rgb_to_hsl(r: int, g: int, b: int) -> Tuple[float, float, float]:
    """Converts 0-255 RGB values to HSL (H: 0-360, S: 0-100, L: 0-100)."""
    h, l, s = colorsys.rgb_to_hls(r / 255.0, g / 255.0, b / 255.0)
    return (h * 360.0, s * 100.0, l * 100.0)

async def extract_accent_color(image_url: str, client: httpx.AsyncClient) -> str:
    """
    Downloads image or reads local asset, finds dominant vibrant hue,
    and returns a tailored CSS HSL or HEX string suitable for dark UI player backdrop.
    """
    default_accent = "#810100"  # Signature cherry red / maroon
    
    if not image_url or image_url.startswith("/"):
        return default_accent

    try:
        response = await client.get(image_url, timeout=3.0)
        if response.status_code != 200:
            return default_accent

        img = Image.open(io.BytesIO(response.content)).convert("RGBA")
        img.thumbnail((50, 50))  # Downsample for lightning-fast scanning

        pixels = list(img.getdata())
        best_hsl = None
        max_score = -1.0

        for r, g, b, a in pixels:
            if a < 200:
                continue

            h, s, l = rgb_to_hsl(r, g, b)
            # Filter out near-blacks, near-whites, and washed-out greys
            if l < 10 or l > 90 or s < 15:
                continue

            # Prioritize rich saturation & vibrant mid-tones
            score = (s / 100.0) * (1.0 - abs(l - 50.0) / 55.0)
            
            # Boost red/maroon & cyan/blue frequencies; penalize muted yellows
            if 30 <= h <= 70:
                score *= 0.2
            if h <= 25 or h >= 340:
                score *= 1.4
            if 200 <= h <= 280:
                score *= 1.2

            if score > max_score:
                max_score = score
                best_hsl = (h, s, l)

        if best_hsl:
            h, s, l = best_hsl
            # Enforce dark theme readability: keep saturation strong, make background dark
            final_s = min(max(s * 1.2, 60.0), 85.0)
            final_l = min(max(l * 0.25, 12.0), 18.0)
            return f"hsl({round(h)}, {round(final_s)}%, {round(final_l)}%)"

        return default_accent

    except Exception as e:
        logger.warning(f"Could not extract accent color from image {image_url}: {e}")
        return default_accent
