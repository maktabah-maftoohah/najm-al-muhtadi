#!/usr/bin/env python3
"""
Convert local PDFs (pdf/nmrm1.pdf, pdf/nmrm2.pdf) into
compressed, self-hosted WebP page images under pages/v1/ and pages/v2/.

Output layout:
  pages/v1/0000.webp .. pages/v1/0639.webp  (640 leaves)
  pages/v2/0000.webp .. pages/v2/0671.webp  (672 leaves)
  data/flipbook-manifest.json               (volume leaf counts & dimensions)

Requires: PyMuPDF (fitz) and Pillow (PIL).
"""

import argparse
import concurrent.futures
import json
import time
from pathlib import Path

import fitz
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
PDF_DIR = ROOT / "pdf"
PAGES_DIR = ROOT / "pages"
DATA_DIR = ROOT / "data"


def render_volume(vol: int, width: int, quality: int, force: bool) -> dict:
    pdf_path = PDF_DIR / f"nmrm{vol}.pdf"
    if not pdf_path.exists():
        raise FileNotFoundError(f"Missing PDF: {pdf_path}")

    out_dir = PAGES_DIR / f"v{vol}"
    out_dir.mkdir(parents=True, exist_ok=True)

    doc = fitz.open(pdf_path)
    total_leaves = len(doc)
    t0 = time.time()
    bytes_total = 0
    converted = 0

    for leaf in range(total_leaves):
        out_path = out_dir / f"{leaf:04d}.webp"
        if out_path.exists() and not force:
            bytes_total += out_path.stat().st_size
            continue

        page = doc[leaf]
        scale = width / page.rect.width
        # Keep color for covers/frontmatter (first 8 and last 4 leaves), grayscale for interior text pages
        use_color = leaf < 8 or leaf >= total_leaves - 4
        cs = fitz.csRGB if use_color else fitz.csGRAY
        pix = page.get_pixmap(matrix=fitz.Matrix(scale, scale), colorspace=cs, alpha=False)
        mode = "RGB" if pix.n == 3 else "L"
        img = Image.frombytes(mode, [pix.width, pix.height], pix.samples)
        img.save(out_path, format="WEBP", quality=quality, method=4)
        bytes_total += out_path.stat().st_size
        converted += 1
        if converted % 100 == 0:
            print(f"  v{vol}: {leaf + 1}/{total_leaves} leaves ({bytes_total / (1024 * 1024):.1f} MB, {time.time() - t0:.1f}s)", flush=True)

    doc.close()
    mb = bytes_total / (1024 * 1024)
    print(f"[OK] Vol. {vol}: {total_leaves} WebP leaves ({converted} newly rendered), {mb:.2f} MB in {time.time() - t0:.1f}s", flush=True)
    return {
        "volume": vol,
        "total_leaves": total_leaves,
        "dir": f"./pages/v{vol}",
        "total_mb": round(mb, 2),
    }


def main():
    parser = argparse.ArgumentParser(description="Convert nmrm1.pdf and nmrm2.pdf to compressed WebP pages.")
    parser.add_argument("--width", type=int, default=880, help="Target pixel width (default: 880)")
    parser.add_argument("--quality", type=int, default=72, help="WebP quality 0-100 (default: 72)")
    parser.add_argument("--force", action="store_true", help="Re-render existing WebP files")
    args = parser.parse_args()

    # Render Vol 1 and Vol 2 in parallel
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as ex:
        f1 = ex.submit(render_volume, 1, args.width, args.quality, args.force)
        f2 = ex.submit(render_volume, 2, args.width, args.quality, args.force)
        v1_info = f1.result()
        v2_info = f2.result()

    manifest = {
        "collection": "najm-al-muhtadi",
        "format": "webp",
        "width": args.width,
        "quality": args.quality,
        "default_edition": "print",
        "editions": [
            {
                "id": "print",
                "label_ms": "Edisi Cetak (Dar al-Taqwa 2019)",
                "label_en": "Print Edition (Dar al-Taqwa 2019)",
                "label_ar": "الطبعة المطبوعة (دار التقوى ٢٠١٩)",
                "volumes": {
                    "1": v1_info,
                    "2": v2_info,
                },
            }
        ],
        "volumes": {
            "1": v1_info,
            "2": v2_info,
        },
    }
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    (DATA_DIR / "flipbook-manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2),
        encoding="utf-8",
        newline="\n",
    )
    print(f"[DONE] Wrote data/flipbook-manifest.json (total {v1_info['total_mb'] + v2_info['total_mb']:.2f} MB)")


if __name__ == "__main__":
    main()
