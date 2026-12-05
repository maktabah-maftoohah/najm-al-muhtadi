#!/usr/bin/env python3
"""Project structure, encoding, subpath, sitemap, and invariant verification for najm-al-muhtadi."""
import os
import xml.etree.ElementTree as ET
from pathlib import Path

TEXT_EXTS = {".json", ".js", ".mjs", ".css", ".html", ".py", ".md", ".xml", ".txt", ".webmanifest", ".yml"}
BASE_URL = "https://maktabah-maftoohah.github.io/najm-al-muhtadi"


def test_project():
    root = Path(__file__).resolve().parent.parent
    required = [
        "index.html",
        "flipbook.html",
        "404.html",
        "AGENTS.md",
        "README.md",
        ".nojekyll",
        ".gitignore",
        ".vscode/launch.json",
        ".vscode/tasks.json",
        "manifest.webmanifest",
        "sw.js",
        "icon.svg",
        "robots.txt",
        "sitemap.xml",
        "llms.txt",
        "css/main.css",
        "css/flipbook.css",
        "css/fonts.css",
        "fonts/amiri-arabic-400.woff2",
        "fonts/amiri-arabic-700.woff2",
        "fonts/amiri-latin-400.woff2",
        "fonts/inter-latin-400.woff2",
        "fonts/inter-latin-600.woff2",
        "fonts/inter-latin-700.woff2",
        "assets/icon-192.png",
        "assets/icon-512.png",
        "assets/icon-maskable-512.png",
        "assets/og-cover.png",
        "js/app.js",
        "js/flipbook.js",
        "js/search-utils.js",
        "data/collection.json",
        "data/search-index.json",
        "data/flipbook-manifest.json",
        "data/crossref.json",
        "hal-551/index.html",
    ]
    for rel in required:
        assert (root / rel).exists(), f"Missing required file: {rel}"

    for i in range(17):
        assert (root / "bab" / str(i) / "index.html").exists(), f"Missing static SEO page: bab/{i}/index.html"

    # Verify every sitemap.xml <loc> resolves to an existing index.html on disk
    tree = ET.parse(root / "sitemap.xml")
    ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    locs = [el.text.strip() for el in tree.findall(".//sm:loc", ns) if el.text]
    assert len(locs) == 20, f"Expected 20 URLs in sitemap.xml, got {len(locs)}"
    for loc in locs:
        assert loc.startswith(BASE_URL + "/"), f"Unexpected sitemap loc: {loc}"
        rel_url = loc[len(BASE_URL) + 1:].strip("/")
        if not rel_url:
            target = root / "index.html"
        elif rel_url.endswith(".html"):
            target = root / rel_url
        else:
            target = root / rel_url / "index.html"
        assert target.exists(), f"Sitemap URL missing file on disk: {loc} -> {target}"

    # Check UTF-8 without BOM, relative paths, and zero github.com links in HTML/JS
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in (".git", "__pycache__", "node_modules", "scratch")]
        for fn in filenames:
            fp = Path(dirpath) / fn
            ext = fp.suffix.lower()
            if ext not in TEXT_EXTS:
                continue
            raw = fp.read_bytes()
            assert not raw.startswith(b"\xef\xbb\xbf"), f"UTF-8 BOM detected in {fp}"
            txt = raw.decode("utf-8")
            if ext in {".html", ".js"}:
                low = txt.lower()
                assert "github.com/maktabah-maftoohah" not in low, f"Forbidden GitHub repo link in {fp}"
                assert 'href="https://github.com' not in low, f"Forbidden GitHub link in {fp}"
                for idx, line in enumerate(txt.splitlines(), 1):
                    if ('href="/' in line or 'src="/' in line or "fetch('/" in line or 'fetch("/' in line) and "//" not in line and "http" not in line:
                        raise AssertionError(f"Absolute root path in {fp}:{idx}: {line.strip()}")

    print("Project structure & invariant verification PASSED for najm-al-muhtadi.")


if __name__ == "__main__":
    test_project()
