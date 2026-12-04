#!/usr/bin/env python3
"""Data integrity & provenance verification for najm-al-muhtadi datasets."""
import json
from pathlib import Path


def test_data():
    root = Path(__file__).resolve().parent.parent
    data_dir = root / "data"

    col_path = data_dir / "collection.json"
    assert col_path.exists(), "data/collection.json missing"
    col = json.loads(col_path.read_text(encoding="utf-8"))

    assert col.get("collection") == "najm-al-muhtadi"
    assert col.get("title_ar") == "نجم المهتدي ورجم المعتدي"
    assert col.get("provenance", {}).get("primary_edition"), "Missing provenance.primary_edition"

    chapters = col.get("chapters", [])
    assert len(chapters) == 17, f"Expected 17 chapters (Intro + 16 Abwab), got {len(chapters)}"

    featured = col.get("featured_passages", [])
    assert any(p.get("id") == "hal-551-nas-shafii" for p in featured), "Missing key hal-551-nas-shafii passage"

    total_pages = 0
    for ch in chapters:
        num = ch["number"]
        ch_file = data_dir / "chapters" / f"{num:02d}.json"
        assert ch_file.exists(), f"Missing chapter file: {ch_file}"
        ch_data = json.loads(ch_file.read_text(encoding="utf-8"))
        pages = ch_data.get("pages", [])
        assert len(pages) > 0, f"Chapter {num} has 0 pages"
        assert len(pages) == ch["total_pages"], f"Chapter {num} page count mismatch"
        total_pages += len(pages)

    assert total_pages == col["metrics"]["total_digitized_pages"], "Total page metric mismatch"

    # Verify Bab 15 contains Volume 2 Page 429 (key citation)
    bab15 = json.loads((data_dir / "chapters" / "15.json").read_text(encoding="utf-8"))
    p429 = [p for p in bab15["pages"] if p["volume"] == 2 and p["page"] == 429]
    assert len(p429) == 1, "Expected Vol. 2 p. 429 in Bab 15"
    assert "الشافعي" in p429[0]["text"], "Expected Imam al-Shafi'i citation on Vol. 2 p. 429"

    # Verify search-index.json
    idx = json.loads((data_dir / "search-index.json").read_text(encoding="utf-8"))
    assert len(idx.get("chapters", [])) == 17, "search-index.json should index all 17 chapters"

    print(f"Data integrity verification PASSED ({len(chapters)} chapters, {total_pages} digitized pages).")


if __name__ == "__main__":
    test_data()
