#!/usr/bin/env python3
"""
HafızaYDS Image Optimizer
-------------------------
Converts top-level images in assets/images/ into:
  - assets/images/webp/<name>.webp  (width=800px, quality=75, capped < 100KB)
  - assets/images/thumb/<name>.webp (width=160px, quality=70)
and moves the original source files into assets/images/original/.
"""

from pathlib import Path
import shutil
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
IMAGES_DIR = ROOT / "assets" / "images"
WEBP_DIR = IMAGES_DIR / "webp"
THUMB_DIR = IMAGES_DIR / "thumb"
ORIGINAL_DIR = IMAGES_DIR / "original"

SUPPORTED_EXTS = {".jpg", ".jpeg", ".png", ".webp"}
MAX_WEBP_BYTES = 100 * 1024


def resize_to_width(img: Image.Image, target_width: int) -> Image.Image:
    w, h = img.size
    if w <= target_width:
        return img.copy()
    target_height = max(1, round(h * (target_width / w)))
    return img.resize((target_width, target_height), Image.Resampling.LANCZOS)


def save_webp_under_limit(img: Image.Image, dest: Path, initial_quality: int, max_bytes: int | None = None) -> int:
    quality = initial_quality
    while True:
        img.save(dest, format="WEBP", quality=quality, method=6)
        size = dest.stat().st_size
        if max_bytes is None or size <= max_bytes or quality <= 50:
            return size
        quality -= 5


def main() -> None:
    WEBP_DIR.mkdir(parents=True, exist_ok=True)
    THUMB_DIR.mkdir(parents=True, exist_ok=True)
    ORIGINAL_DIR.mkdir(parents=True, exist_ok=True)

    sources = sorted(
        p for p in IMAGES_DIR.iterdir()
        if p.is_file() and p.suffix.lower() in SUPPORTED_EXTS
    )

    if not sources:
        print("Optimize edilecek yeni görsel bulunamadı (assets/images/ kök dizini boş).")
        return

    for src in sources:
        stem = src.stem
        with Image.open(src) as raw:
            img = ImageOps.exif_transpose(raw).convert("RGB")
            webp_img = resize_to_width(img, 800)
            thumb_img = resize_to_width(img, 160)

        webp_path = WEBP_DIR / f"{stem}.webp"
        thumb_path = THUMB_DIR / f"{stem}.webp"

        webp_size = save_webp_under_limit(webp_img, webp_path, initial_quality=75, max_bytes=MAX_WEBP_BYTES)
        thumb_size = save_webp_under_limit(thumb_img, thumb_path, initial_quality=70)

        orig_dest = ORIGINAL_DIR / src.name
        if orig_dest.exists():
            orig_dest.unlink()
        shutil.move(str(src), str(orig_dest))

        print(
            f"{src.name} -> webp/{webp_path.name} ({webp_size / 1024:.1f} KB), "
            f"thumb/{thumb_path.name} ({thumb_size / 1024:.1f} KB), "
            f"original/{orig_dest.name}"
        )


if __name__ == "__main__":
    main()
