#!/usr/bin/env python3
"""Project structure, encoding, subpath, and invariant verification for najm-al-muhtadi."""
import os
from pathlib import Path

TEXT_EXTS = {".json", ".js", ".css", ".html", ".py", ".md", ".xml", ".txt", ".webmanifest", ".yml"}


def test_project():
    root = Path(__file__).resolve().parent.parent
    required = [
        "index.html",
        "404.html",
        "AGENTS.md",
        "README.md",
        ".nojekyll",
        ".gitignore",
        "manifest.webmanifest",
        "sw.js",
        "icon.svg",
        "robots.txt",
        "sitemap.xml",
        "llms.txt",
        "css/main.css",
        "js/app.js",
        "data/collection.json",
        "data/search-index.json",
        "hal-551/index.html",
    ]
    for rel in required:
        assert (root / rel).exists(), f"Missing required file: {rel}"

    for i in range(17):
        assert (root / "bab" / str(i) / "index.html").exists(), f"Missing static SEO page: bab/{i}/index.html"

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
