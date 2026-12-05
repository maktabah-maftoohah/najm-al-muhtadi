#!/usr/bin/env python3
"""Generate pre-rendered SEO static pages, sitemap.xml, robots.txt, and llms.txt for najm-al-muhtadi."""
import html
import json
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
BASE_URL = "https://maktabah-maftoohah.github.io/najm-al-muhtadi"
ORG_URL = "https://maktabah-maftoohah.github.io"
TODAY = datetime.now(timezone.utc).strftime("%Y-%m-%d")

AI_BOTS = [
    "Googlebot",
    "Bingbot",
    "GPTBot",
    "ChatGPT-User",
    "ClaudeBot",
    "PerplexityBot",
    "Google-Extended",
    "Applebot-Extended",
]


def xml_escape(val: str) -> str:
    return html.escape(str(val), quote=True)


def make_robots() -> str:
    lines = ["User-agent: *", "Allow: /", "", "# Dedicated AI & Web Search Crawlers"]
    for bot in AI_BOTS:
        lines.append(f"User-agent: {bot}\nAllow: /\n")
    lines.append("# Sitemaps")
    lines.append(f"Sitemap: {BASE_URL}/sitemap.xml")
    lines.append("")
    lines.append("# AI & Large Language Model Discovery Reference (https://llmstxt.org/)")
    lines.append(f"llms.txt: {BASE_URL}/llms.txt")
    return "\n".join(lines) + "\n"


def make_sitemap(urls: list[dict]) -> str:
    out = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
        '        xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ]
    for u in urls:
        out.append("  <url>")
        out.append(f"    <loc>{xml_escape(u['loc'])}</loc>")
        for alt in u.get("alternates", []):
            out.append(f'    <xhtml:link rel="alternate" hreflang="{alt["hreflang"]}" href="{xml_escape(alt["href"])}" />')
        out.append(f"    <lastmod>{TODAY}</lastmod>")
        out.append(f"    <changefreq>{u.get('changefreq', 'monthly')}</changefreq>")
        out.append(f"    <priority>{u.get('priority', '0.8')}</priority>")
        out.append("  </url>")
    out.append("</urlset>\n")
    return "\n".join(out)


def main():
    collection = json.loads((DATA_DIR / "collection.json").read_text(encoding="utf-8"))
    chapters = collection.get("chapters", [])
    featured = collection.get("featured_passages", [])

    sitemap_urls = [
        {
            "loc": f"{BASE_URL}/",
            "alternates": [
                {"hreflang": "ms", "href": f"{BASE_URL}/?lang=ms"},
                {"hreflang": "en", "href": f"{BASE_URL}/?lang=en"},
                {"hreflang": "ar", "href": f"{BASE_URL}/?lang=ar"},
                {"hreflang": "x-default", "href": f"{BASE_URL}/"},
            ],
            "changefreq": "weekly",
            "priority": "1.0",
        }
    ]

    # 1. Dedicated page for Hal. 551 (Dar al-Taqwa 2019: Vol. 2, p. 430 / leaf 429)
    hal551 = next((p for p in featured if p["id"] == "hal-551-nas-shafii"), None)
    if hal551:
        hal_dir = ROOT / "hal-551"
        hal_dir.mkdir(parents=True, exist_ok=True)
        hal_loc = f"{BASE_URL}/hal-551/"
        sitemap_urls.append({
            "loc": hal_loc,
            "alternates": [
                {"hreflang": "ms", "href": f"{hal_loc}?lang=ms"},
                {"hreflang": "en", "href": f"{hal_loc}?lang=en"},
                {"hreflang": "ar", "href": f"{hal_loc}?lang=ar"},
                {"hreflang": "x-default", "href": hal_loc},
            ],
            "changefreq": "monthly",
            "priority": "0.95",
        })

        target_vol = hal551["volume"]
        target_page = hal551["print_page"]
        reader_href = f"../index.html?view=reader&amp;bab=15&amp;vol={target_vol}&amp;page={target_page}"

        hal_ld = {
            "@context": "https://schema.org",
            "@type": "Quotation",
            "name": hal551["title_ms"],
            "alternateName": hal551["title_ar"],
            "text": hal551["arabic"],
            "inLanguage": ["ar", "ms", "en"],
            "isPartOf": {
                "@type": "Book",
                "name": "Najm al-Muhtadi wa Rajm al-Mu'tadi (نجم المهتدي ورجم المعتدي)",
                "url": f"{BASE_URL}/",
                "author": {
                    "@type": "Person",
                    "name": collection["author"]["name_en"],
                },
            },
            "url": hal_loc,
        }

        hal_html = f"""<!DOCTYPE html>
<html lang="ms" dir="ltr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{html.escape(hal551['title_ms'])} — Najm al-Muhtadi | Maktabah Maftoohah</title>
  <meta name="description" content="{html.escape(hal551['provenance_note_ms'])}">
  <link rel="canonical" href="{hal_loc}">
  <link rel="alternate" hreflang="ms" href="{hal_loc}?lang=ms">
  <link rel="alternate" hreflang="en" href="{hal_loc}?lang=en">
  <link rel="alternate" hreflang="ar" href="{hal_loc}?lang=ar">
  <link rel="alternate" hreflang="x-default" href="{hal_loc}">
  <meta property="og:type" content="article">
  <meta property="og:site_name" content="Maktabah Maftoohah — Najm al-Muhtadi">
  <meta property="og:title" content="{html.escape(hal551['title_ms'])}">
  <meta property="og:description" content="{html.escape(hal551['provenance_note_ms'])}">
  <meta property="og:url" content="{hal_loc}">
  <script type="application/ld+json">
{json.dumps(hal_ld, ensure_ascii=False, indent=2)}
  </script>
</head>
<body style="background:#064e3b;color:#f8fafc;font-family:system-ui,-apple-system,sans-serif;display:flex;justify-content:center;align-items:center;min-height:100vh;margin:0;padding:1.5rem;">
  <main style="max-width:760px;background:#022c22;border:1px solid rgba(245,158,11,0.45);border-radius:16px;padding:2rem;">
    <div style="font-size:0.85rem;color:#fbbf24;font-weight:700;margin-bottom:0.5rem;">{html.escape(hal551['badge_ms'])} · {html.escape(hal551['ms_citation'])}</div>
    <h1 style="font-size:1.4rem;margin:0 0 1rem 0;">{html.escape(hal551['title_ms'])}</h1>
    <div lang="ar" dir="rtl" style="font-family:'Amiri','Traditional Arabic',serif;font-size:1.45rem;line-height:2;color:#fef3c7;margin-bottom:1.25rem;white-space:pre-line;">{html.escape(hal551['arabic'])}</div>
    <div style="font-size:0.78rem;color:#93c5fd;margin-bottom:0.4rem;">{html.escape(hal551['translation_source_ms'])}</div>
    <div lang="ms" style="font-size:0.95rem;color:#d1fae5;line-height:1.7;margin-bottom:1rem;border-left:3px solid #10b981;padding-left:1rem;white-space:pre-line;">{html.escape(hal551['translation_ms'])}</div>
    <div style="font-size:0.78rem;color:#93c5fd;margin-bottom:0.4rem;">{html.escape(hal551['translation_source_en'])}</div>
    <div lang="en" style="font-size:0.92rem;color:#cbd5e1;line-height:1.65;margin-bottom:1.25rem;border-left:3px solid #3b82f6;padding-left:1rem;white-space:pre-line;">{html.escape(hal551['translation_en'])}</div>
    <p style="font-size:0.82rem;color:#94a3b8;margin-bottom:1.25rem;">{html.escape(hal551['provenance_note_ms'])}</p>
    <div style="display:flex;flex-wrap:wrap;gap:0.75rem;">
      <a href="{reader_href}" style="display:inline-block;background:#10b981;color:#022c22;text-decoration:none;font-weight:700;padding:0.7rem 1.3rem;border-radius:8px;">Buka dalam Pembaca Penuh (Bab 15 · Jil. {target_vol} Hlm. {target_page}) ↗</a>
      <a href="{html.escape(hal551['bookreader_url'])}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:#f59e0b;color:#022c22;text-decoration:none;font-weight:700;padding:0.7rem 1.3rem;border-radius:8px;">Lihat Imbasan Asal (Archive.org) ↗</a>
    </div>
  </main>
</body>
</html>
"""
        (hal_dir / "index.html").write_text(hal_html, encoding="utf-8", newline="\n")

    # 2. Pre-rendered static pages for all 17 chapters (bab/0 .. bab/16)
    for ch in chapters:
        num = ch["number"]
        ch_dir = ROOT / "bab" / str(num)
        ch_dir.mkdir(parents=True, exist_ok=True)
        ch_loc = f"{BASE_URL}/bab/{num}/"

        sitemap_urls.append({
            "loc": ch_loc,
            "alternates": [
                {"hreflang": "ms", "href": f"{ch_loc}?lang=ms"},
                {"hreflang": "en", "href": f"{ch_loc}?lang=en"},
                {"hreflang": "ar", "href": f"{ch_loc}?lang=ar"},
                {"hreflang": "x-default", "href": ch_loc},
            ],
            "changefreq": "monthly",
            "priority": "0.9" if num in (0, 15) else "0.8",
        })

        ch_json_path = DATA_DIR / "chapters" / f"{num:02d}.json"
        ch_data = json.loads(ch_json_path.read_text(encoding="utf-8"))
        # Prefer first readable text page (skip ornamental title/divider noise pages)
        readable = [p for p in ch_data.get("pages", []) if p.get("page_type") == "text"]
        first_clean = readable[0] if readable else (ch_data["pages"][0] if ch_data.get("pages") else None)
        excerpt_ar = (first_clean["text"][:600] if first_clean else "").strip()

        page_title = f"{ch['title_ms']} — Najm al-Muhtadi | Maktabah Maftoohah"
        ch_ld = {
            "@context": "https://schema.org",
            "@type": "Chapter",
            "name": ch["title_ms"],
            "alternateName": ch["title_ar"],
            "position": num,
            "description": ch["summary_ms"],
            "inLanguage": ["ar", "ms", "en"],
            "isPartOf": {
                "@type": "Book",
                "name": "Najm al-Muhtadi wa Rajm al-Mu'tadi (نجم المهتدي ورجم المعتدي)",
                "url": f"{BASE_URL}/",
                "publisher": {
                    "@type": "Organization",
                    "name": "Maktabah Maftoohah",
                    "url": f"{ORG_URL}/",
                },
            },
            "url": ch_loc,
        }

        ch_html = f"""<!DOCTYPE html>
<html lang="ms" dir="ltr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{html.escape(page_title)}</title>
  <meta name="description" content="{html.escape(ch['summary_ms'])}">
  <link rel="canonical" href="{ch_loc}">
  <link rel="alternate" hreflang="ms" href="{ch_loc}?lang=ms">
  <link rel="alternate" hreflang="en" href="{ch_loc}?lang=en">
  <link rel="alternate" hreflang="ar" href="{ch_loc}?lang=ar">
  <link rel="alternate" hreflang="x-default" href="{ch_loc}">
  <meta property="og:type" content="article">
  <meta property="og:site_name" content="Maktabah Maftoohah — Najm al-Muhtadi">
  <meta property="og:title" content="{html.escape(page_title)}">
  <meta property="og:description" content="{html.escape(ch['summary_ms'])}">
  <meta property="og:url" content="{ch_loc}">
  <script type="application/ld+json">
{json.dumps(ch_ld, ensure_ascii=False, indent=2)}
  </script>
</head>
<body style="background:#064e3b;color:#f8fafc;font-family:system-ui,-apple-system,sans-serif;display:flex;justify-content:center;align-items:center;min-height:100vh;margin:0;padding:1.5rem;">
  <main style="max-width:740px;background:#022c22;border:1px solid rgba(16,185,129,0.4);border-radius:16px;padding:2rem;">
    <div style="font-size:0.85rem;color:#34d399;font-weight:700;margin-bottom:0.4rem;">Maktabah Maftoohah — Najm al-Muhtadi wa Rajm al-Mu'tadi</div>
    <h1 style="font-size:1.35rem;margin:0 0 0.4rem 0;">{html.escape(ch['title_ms'])}</h1>
    <div lang="ar" dir="rtl" style="font-family:'Amiri','Traditional Arabic',serif;font-size:1.45rem;color:#fbbf24;margin-bottom:1rem;">{html.escape(ch['title_ar'])}</div>
    <p lang="ms" style="font-size:0.95rem;color:#d1fae5;line-height:1.65;margin-bottom:0.85rem;">{html.escape(ch['summary_ms'])}</p>
    <p lang="en" style="font-size:0.9rem;color:#cbd5e1;line-height:1.6;margin-bottom:1.15rem;">{html.escape(ch['summary_en'])}</p>
    <div style="font-size:0.78rem;color:#fbbf24;margin-bottom:0.4rem;">Pratonton OCR Mentah (Belum Disemak Pruf — Rujuk Imbasan Asal di Pembaca)</div>
    <div lang="ar" dir="rtl" style="font-family:'Amiri','Traditional Arabic',serif;font-size:1.25rem;color:#fef3c7;background:rgba(255,255,255,0.05);padding:1rem;border-radius:10px;line-height:1.9;margin-bottom:1.25rem;">{html.escape(excerpt_ar)}...</div>
    <a href="../../index.html?view=reader&amp;bab={num}" style="display:inline-block;background:#10b981;color:#022c22;text-decoration:none;font-weight:700;padding:0.7rem 1.3rem;border-radius:8px;">Buka Bab Penuh ({ch['total_pages']} Halaman) ↗</a>
  </main>
</body>
</html>
"""
        (ch_dir / "index.html").write_text(ch_html, encoding="utf-8", newline="\n")

    # 3. Write robots.txt, sitemap.xml, and llms.txt
    (ROOT / "robots.txt").write_text(make_robots(), encoding="utf-8", newline="\n")
    (ROOT / "sitemap.xml").write_text(make_sitemap(sitemap_urls), encoding="utf-8", newline="\n")

    llms_lines = [
        "# Maktabah Maftoohah — Najm al-Muhtadi wa Rajm al-Mu'tadi (نجم المهتدي ورجم المعتدي)",
        f"> Author: {collection['author']['name_en']} ({collection['author']['dates']})",
        f"> Edition: {collection['provenance']['primary_edition']}",
        f"> Digitized Scope: {collection['metrics']['total_volumes']} Volumes, {collection['metrics']['total_abwab']} Chapters + Introduction, {collection['metrics']['total_digitized_pages']} Pages.",
        "> Integrity Note: Full-page text is raw unproofread hOCR from Internet Archive (njmmuhtdi); verify citations against linked IIIF/BookReader page scans. Featured Arabic excerpts are scan-verified; MS/EN translations are AI-assisted and pending scholarly review.",
        "",
        "## Key Citation",
        f"- [Hal. 551 / Bab 15 (Dar al-Taqwa 2019: Vol. 2, p. 430) — Imam al-Shafi'i via Qadi al-Husayn]({BASE_URL}/hal-551/)",
        "",
        "## Chapters",
    ]
    for ch in chapters:
        llms_lines.append(f"- [{ch['title_ms']} ({ch['title_ar']})]({BASE_URL}/bab/{ch['number']}/): {ch['total_pages']} pages")
    llms_lines.extend([
        "",
        "## Machine Endpoints",
        f"- Collection Metadata: {BASE_URL}/data/collection.json",
        f"- Search Index: {BASE_URL}/data/search-index.json",
        f"- Sitemap: {BASE_URL}/sitemap.xml",
    ])
    (ROOT / "llms.txt").write_text("\n".join(llms_lines) + "\n", encoding="utf-8", newline="\n")

    print(f"[DONE] Generated SEO assets: {len(sitemap_urls)} indexed URLs (root + hal-551 + 17 chapters), robots.txt, sitemap.xml, llms.txt.")


if __name__ == "__main__":
    main()
