#!/usr/bin/env python3
"""Data integrity, scan-verification, and provenance verification for najm-al-muhtadi datasets."""
import json
import re
from pathlib import Path


def normalize_arabic(text: str) -> str:
    s = re.sub(r"[\u064B-\u065F\u0670\u0640]", "", text or "")
    s = re.sub(r"[أإآٱ]", "ا", s).replace("ى", "ي").replace("ة", "ه")
    s = re.sub(r"[^\u0621-\u064A\s]", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def test_data():
    root = Path(__file__).resolve().parent.parent
    data_dir = root / "data"

    col_path = data_dir / "collection.json"
    assert col_path.exists(), "data/collection.json missing"
    col = json.loads(col_path.read_text(encoding="utf-8"))

    assert col.get("collection") == "najm-al-muhtadi"
    assert col.get("title_ar") == "نجم المهتدي ورجم المعتدي"
    prov = col.get("provenance", {})
    assert prov.get("primary_edition"), "Missing provenance.primary_edition"
    assert prov.get("page_image_template") == "./pages/v{vol}/{leaf4}.webp", "Missing self-hosted page_image_template"
    assert prov.get("flipbook_template") == "./flipbook.html?vol={vol}&leaf={leaf}", "Missing flipbook_template"

    chapters = col.get("chapters", [])
    assert len(chapters) == 17, f"Expected 17 chapters (Intro + 16 Abwab), got {len(chapters)}"

    total_pages = 0
    seen_vol_pages = set()
    pages_by_vp = {}
    text_pages = 0
    divider_pages = 0

    for ch in chapters:
        num = ch["number"]
        ch_file = data_dir / "chapters" / f"{num:02d}.json"
        assert ch_file.exists(), f"Missing chapter file: {ch_file}"
        ch_data = json.loads(ch_file.read_text(encoding="utf-8"))
        pages = ch_data.get("pages", [])
        assert len(pages) > 0, f"Chapter {num} has 0 pages"
        assert len(pages) == ch["total_pages"], f"Chapter {num} page count mismatch"
        assert ch.get("volume_page_spans"), f"Chapter {num} missing volume_page_spans"

        for p in pages:
            vol, pg, lf = p["volume"], p["page"], p["leaf"]
            assert vol in (1, 2), f"Invalid volume {vol} in chapter {num}"
            assert pg == lf + 1, f"Page/leaf mismatch in ch {num}: V{vol} page={pg} != leaf+1 ({lf + 1})"
            key = (vol, pg)
            assert key not in seen_vol_pages, f"Duplicate page V{vol} p.{pg}"
            seen_vol_pages.add(key)
            pages_by_vp[key] = p["text"]

            assert p.get("page_type") in ("text", "title_or_divider"), f"Invalid page_type on V{vol} p.{pg}"
            assert p.get("ocr_status") in ("ocr_raw", "ocr_unreadable"), f"Invalid ocr_status on V{vol} p.{pg}"
            webp_path = root / "pages" / f"v{vol}" / f"{lf:04d}.webp"
            assert webp_path.exists(), f"Missing self-hosted WebP scan: {webp_path}"
            if p["page_type"] == "title_or_divider":
                divider_pages += 1
            else:
                text_pages += 1

        total_pages += len(pages)

    assert total_pages == col["metrics"]["total_digitized_pages"], "Total page metric mismatch"
    assert text_pages == col["metrics"]["readable_ocr_pages"], "Readable page metric mismatch"
    assert divider_pages == col["metrics"]["divider_or_unreadable_pages"], "Divider page metric mismatch"

    # Verify featured passages: scan-verified metadata, AI translation attribution, bilingual MS+EN, and >=75% OCR overlap
    featured = col.get("featured_passages", [])
    assert len(featured) == 5, f"Expected 5 featured passages, got {len(featured)}"
    assert any(p.get("id") == "hal-551-nas-shafii" for p in featured), "Missing key hal-551-nas-shafii passage"

    for fp in featured:
        fid = fp["id"]
        assert fp.get("verification_status") == "scan_verified", f"{fid}: missing scan_verified status"
        assert fp.get("transcription_source"), f"{fid}: missing transcription_source"
        assert fp.get("translation_ms") and fp.get("translation_en"), f"{fid}: missing MS or EN translation"
        assert fp.get("scan_image_url") and fp.get("flipbook_url"), f"{fid}: missing scan_image_url or flipbook_url"
        assert fp["print_page"] == fp["leaf"] + 1, f"{fid}: print_page != leaf + 1"

        words = [w for w in normalize_arabic(fp["arabic"]).split() if len(w) >= 2]
        nearby = " ".join(
            normalize_arabic(pages_by_vp.get((fp["volume"], fp["print_page"] + offset), ""))
            for offset in (-1, 0, 1)
        )
        overlap = sum(1 for w in words if w in nearby) / max(1, len(words))
        assert overlap >= 0.75, f"{fid}: OCR overlap too low ({overlap:.1%}) against V{fp['volume']} p.{fp['print_page']}"

    # Verify Bab 15 contains Volume 2 Page 430 (leaf 429 — key Imam al-Shafi'i citation)
    bab15 = json.loads((data_dir / "chapters" / "15.json").read_text(encoding="utf-8"))
    p430 = [p for p in bab15["pages"] if p["volume"] == 2 and p["page"] == 430]
    assert len(p430) == 1, "Expected Vol. 2 p. 430 (leaf 429) in Bab 15"
    assert p430[0]["leaf"] == 429, "Expected leaf 429 for Vol. 2 p. 430"
    assert "الشافعي" in p430[0]["text"], "Expected Imam al-Shafi'i citation on Vol. 2 p. 430"

    # Verify search-index.json
    idx = json.loads((data_dir / "search-index.json").read_text(encoding="utf-8"))
    assert len(idx.get("chapters", [])) == 17, "search-index.json should index all 17 chapters"
    assert all(c.get("volume_page_spans") for c in idx["chapters"]), "search-index.json chapters missing volume_page_spans"

    # Verify crossref.json against schemas/crossref.schema.json contract
    xref_path = data_dir / "crossref.json"
    assert xref_path.exists(), "data/crossref.json missing"
    xref = json.loads(xref_path.read_text(encoding="utf-8"))
    assert xref.get("version") and xref.get("generated_at"), "crossref.json missing version or generated_at"
    links = xref.get("links", [])
    assert len(links) >= 40, f"Expected >= 40 verified Quran cross-references, got {len(links)}"
    valid_rels = {"asbabun_nuzul", "quran_citation_in_hadith", "tafsir_narration", "fiqh_evidence", "thematic_parallel"}
    for lk in links:
        assert lk["source"]["repo"] == "najm-al-muhtadi" and lk["source"]["identifier"]
        assert lk["target"]["repo"] == "al-quran" and ":" in lk["target"]["identifier"]
        assert lk["relation_type"] in valid_rels

    print(
        f"Data integrity verification PASSED ({len(chapters)} chapters, {total_pages} digitized pages: "
        f"{text_pages} text, {divider_pages} title/divider; {len(links)} Quran cross-refs; all 5 featured passages scan-verified)."
    )


if __name__ == "__main__":
    test_data()
