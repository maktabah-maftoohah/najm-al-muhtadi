#!/usr/bin/env python3
"""
Deterministic text structural enrichment for najm-al-muhtadi:
1. Separates trailing editor footnotes from main matn lines without altering any character.
2. Extracts validated Quranic [Surah : Ayah] cross-references for data/crossref.json
   conforming to maktabah-orchestrator/schemas/crossref.schema.json.
"""

import re
from datetime import datetime, timezone

# Canonical 114-Surah table: (number, arabic_base, latin_name, total_ayahs)
SURAH_TABLE = [
    (1, "الفاتحه", "Al-Faatiha", 7),
    (2, "البقره", "Al-Baqara", 286),
    (3, "ال عمران", "Aal-i-Imraan", 200),
    (4, "النساء", "An-Nisaa", 176),
    (5, "المائده", "Al-Maaida", 120),
    (6, "الانعام", "Al-An'aam", 165),
    (7, "الاعراف", "Al-A'raaf", 206),
    (8, "الانفال", "Al-Anfaal", 75),
    (9, "التوبه", "At-Tawba", 129),
    (10, "يونس", "Yunus", 109),
    (11, "هود", "Hud", 123),
    (12, "يوسف", "Yusuf", 111),
    (13, "الرعد", "Ar-Ra'd", 43),
    (14, "ابراهيم", "Ibrahim", 52),
    (15, "الحجر", "Al-Hijr", 99),
    (16, "النحل", "An-Nahl", 128),
    (17, "الاسراء", "Al-Israa", 111),
    (18, "الكهف", "Al-Kahf", 110),
    (19, "مريم", "Maryam", 98),
    (20, "طه", "Taa-Haa", 135),
    (21, "الانبياء", "Al-Anbiyaa", 112),
    (22, "الحج", "Al-Hajj", 78),
    (23, "المؤمنون", "Al-Muminoon", 118),
    (24, "النور", "An-Noor", 64),
    (25, "الفرقان", "Al-Furqaan", 77),
    (26, "الشعراء", "Ash-Shu'araa", 227),
    (27, "النمل", "An-Naml", 93),
    (28, "القصص", "Al-Qasas", 88),
    (29, "العنكبوت", "Al-Ankaboot", 69),
    (30, "الروم", "Ar-Room", 60),
    (31, "لقمان", "Luqman", 34),
    (32, "السجده", "As-Sajda", 30),
    (33, "الاحزاب", "Al-Ahzaab", 73),
    (34, "سبا", "Saba", 54),
    (35, "فاطر", "Faatir", 45),
    (36, "يس", "Yaseen", 83),
    (37, "الصافات", "As-Saaffaat", 182),
    (38, "ص", "Saad", 88),
    (39, "الزمر", "Az-Zumar", 75),
    (40, "غافر", "Ghafir", 85),
    (41, "فصلت", "Fussilat", 54),
    (42, "الشوري", "Ash-Shura", 53),
    (43, "الزخرف", "Az-Zukhruf", 89),
    (44, "الدخان", "Ad-Dukhaan", 59),
    (45, "الجاثيه", "Al-Jaathiya", 37),
    (46, "الاحقاف", "Al-Ahqaf", 35),
    (47, "محمد", "Muhammad", 38),
    (48, "الفتح", "Al-Fath", 29),
    (49, "الحجرات", "Al-Hujuraat", 18),
    (50, "ق", "Qaaf", 45),
    (51, "الذاريات", "Adh-Dhaariyat", 60),
    (52, "الطور", "At-Tur", 49),
    (53, "النجم", "An-Najm", 62),
    (54, "القمر", "Al-Qamar", 55),
    (55, "الرحمن", "Ar-Rahmaan", 78),
    (56, "الواقعه", "Al-Waaqia", 96),
    (57, "الحديد", "Al-Hadid", 29),
    (58, "المجادله", "Al-Mujaadila", 22),
    (59, "الحشر", "Al-Hashr", 24),
    (60, "الممتحنه", "Al-Mumtahana", 13),
    (61, "الصف", "As-Saff", 14),
    (62, "الجمعه", "Al-Jumu'a", 11),
    (63, "المنافقون", "Al-Munaafiqoon", 11),
    (64, "التغابن", "At-Taghaabun", 18),
    (65, "الطلاق", "At-Talaaq", 12),
    (66, "التحريم", "At-Tahrim", 12),
    (67, "الملك", "Al-Mulk", 30),
    (68, "القلم", "Al-Qalam", 52),
    (69, "الحاقه", "Al-Haaqqa", 52),
    (70, "المعارج", "Al-Ma'aarij", 44),
    (71, "نوح", "Nooh", 28),
    (72, "الجن", "Al-Jinn", 28),
    (73, "المزمل", "Al-Muzzammil", 20),
    (74, "المدثر", "Al-Muddaththir", 56),
    (75, "القيامه", "Al-Qiyaama", 40),
    (76, "الانسان", "Al-Insaan", 31),
    (77, "المرسلات", "Al-Mursalaat", 50),
    (78, "النبا", "An-Naba", 40),
    (79, "النازعات", "An-Naazi'aat", 46),
    (80, "عبس", "Abasa", 42),
    (81, "التكوير", "At-Takwir", 29),
    (82, "الانفطار", "Al-Infitaar", 19),
    (83, "المطففين", "Al-Mutaffifin", 36),
    (84, "الانشقاق", "Al-Inshiqaaq", 25),
    (85, "البروج", "Al-Burooj", 22),
    (86, "الطارق", "At-Taariq", 17),
    (87, "الاعلي", "Al-A'laa", 19),
    (88, "الغاشيه", "Al-Ghaashiya", 26),
    (89, "الفجر", "Al-Fajr", 30),
    (90, "البلد", "Al-Balad", 20),
    (91, "الشمس", "Ash-Shams", 15),
    (92, "الليل", "Al-Lail", 21),
    (93, "الضحي", "Ad-Dhuhaa", 11),
    (94, "الشرح", "Ash-Sharh", 8),
    (95, "التين", "At-Tin", 8),
    (96, "العلق", "Al-Alaq", 19),
    (97, "القدر", "Al-Qadr", 5),
    (98, "البينه", "Al-Bayyina", 8),
    (99, "الزلزله", "Az-Zalzala", 8),
    (100, "العاديات", "Al-Aadiyaat", 11),
    (101, "القارعه", "Al-Qaari'a", 11),
    (102, "التكاثر", "Al-Takaathur", 8),
    (103, "العصر", "Al-Asr", 3),
    (104, "الهمزه", "Al-Humaza", 9),
    (105, "الفيل", "Al-Fil", 5),
    (106, "قريش", "Quraish", 4),
    (107, "الماعون", "Al-Maa'un", 7),
    (108, "الكوثر", "Al-Kawthar", 3),
    (109, "الكافرون", "Al-Kaafiroon", 6),
    (110, "النصر", "An-Nasr", 3),
    (111, "المسد", "Al-Masad", 5),
    (112, "الاخلاص", "Al-Ikhlaas", 4),
    (113, "الفلق", "Al-Falaq", 5),
    (114, "الناس", "An-Naas", 6),
]

SURAH_BY_NAME = {}
for num, ar_name, latin, ayahs in SURAH_TABLE:
    SURAH_BY_NAME[ar_name] = (num, latin, ayahs)
    if ar_name.startswith("ال"):
        SURAH_BY_NAME[ar_name[2:]] = (num, latin, ayahs)
    if ar_name == "ال عمران":
        SURAH_BY_NAME["ال عمران"] = (num, latin, ayahs)

FOOTNOTE_START_RE = re.compile(r"^\s*[\(（\)]\s*[0-9٠-٩]{1,2}\s*[\)）\(]")
FOOTNOTE_INLINE_RE = re.compile(r"(?<=[\.\؟\!])\s+([\(（\)]\s*[1١]\s*[\)）\(]\s+\S)")
QURAN_REF_RE = re.compile(r"\[([^\[\]\n]{2,30}?)\s*:\s*([0-9٠-٩]{1,3})(?:\s*[-–]\s*([0-9٠-٩]{1,3}))?\]")
AR_DIGITS = str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789")


def _norm_ar(s: str) -> str:
    s = re.sub(r"[\u064B-\u065F\u0670\u0640\u06DF-\u06E8\u06EA-\u06ED]", "", s or "")
    s = re.sub(r"[أإآٱ]", "ا", s).replace("ى", "ي").replace("ة", "ه")
    return re.sub(r"\s+", " ", s).strip()


def split_matn_footnotes(text: str) -> tuple[str, list[str]]:
    """
    Deterministically split trailing editor footnote lines from main page text.
    Handles both start-of-line markers and inline '(1) ...' merged by OCR onto the last matn line.
    Never modifies or drops characters from any line.
    """
    lines = (text or "").splitlines()
    if len(lines) < 3:
        return (text or "", [])

    # 1. Check start-of-line footnote markers in the lower half of the page
    start_scan = max(1, len(lines) // 2)
    split_idx = None
    for idx in range(start_scan, len(lines)):
        if FOOTNOTE_START_RE.match(lines[idx]):
            split_idx = idx
            break

    if split_idx is not None:
        matn = "\n".join(lines[:split_idx]).strip()
        footnotes = [ln.strip() for ln in lines[split_idx:] if ln.strip()]
        return (matn, footnotes)

    # 2. Check inline footnote '(1) ...' / ')١( ...' merged onto one of the last 3 lines
    tail_scan = max(1, len(lines) - 3)
    for idx in range(tail_scan, len(lines)):
        m = FOOTNOTE_INLINE_RE.search(lines[idx])
        if m:
            before = lines[idx][:m.start()].strip()
            fn_first = lines[idx][m.start():].strip()
            matn_lines = lines[:idx] + ([before] if before else [])
            footnotes = [fn_first] + [ln.strip() for ln in lines[idx + 1:] if ln.strip()]
            return ("\n".join(matn_lines).strip(), footnotes)

    return (text or "", [])


def extract_quran_refs(text: str) -> list[dict]:
    """Extract and validate [Surah : Ayah] citations against canonical Surah ayah bounds."""
    seen = set()
    refs = []
    for m in QURAN_REF_RE.finditer(text or ""):
        sname = _norm_ar(m.group(1))
        info = SURAH_BY_NAME.get(sname)
        if not info:
            continue
        surah_num, latin, max_ayah = info
        ayah = int(m.group(2).translate(AR_DIGITS))
        if not (1 <= ayah <= max_ayah):
            continue
        key = (surah_num, ayah)
        if key in seen:
            continue
        seen.add(key)
        refs.append({
            "surah": surah_num,
            "ayah": ayah,
            "surah_name": latin,
            "identifier": f"{surah_num}:{ayah}",
            "url": f"https://maktabah-maftoohah.github.io/al-quran/#{surah_num}:{ayah}",
        })
    return refs


def build_crossref_payload(all_chapter_pages: list[tuple[int, dict]], featured_passages: list[dict]) -> dict:
    """Build data/crossref.json conforming to schemas/crossref.schema.json."""
    links = []
    seen = set()

    for ch_num, page in all_chapter_pages:
        vol = page["volume"]
        pg = page["page"]
        for ref in page.get("quran_refs", []):
            key = (vol, pg, ref["identifier"])
            if key in seen:
                continue
            seen.add(key)
            links.append({
                "source": {
                    "repo": "najm-al-muhtadi",
                    "identifier": f"v{vol}:p{pg}",
                    "title": f"Najm al-Muhtadi (Ch. {ch_num}, Vol. {vol}, p. {pg})",
                },
                "target": {
                    "repo": "al-quran",
                    "identifier": ref["identifier"],
                    "title": f"Surah {ref['surah_name']} ({ref['identifier']})",
                },
                "relation_type": "fiqh_evidence" if ch_num == 15 else "thematic_parallel",
                "confidence": 0.95,
                "scholarly_source": "Dar al-Taqwa (2019) bracketed Quranic citation",
            })

    for fp in featured_passages:
        for ref in extract_quran_refs(fp.get("arabic", "")):
            key = (fp["volume"], fp["print_page"], ref["identifier"])
            if key in seen:
                continue
            seen.add(key)
            links.append({
                "source": {
                    "repo": "najm-al-muhtadi",
                    "identifier": f"v{fp['volume']}:p{fp['print_page']}",
                    "title": fp.get("title_en", fp["id"]),
                },
                "target": {
                    "repo": "al-quran",
                    "identifier": ref["identifier"],
                    "title": f"Surah {ref['surah_name']} ({ref['identifier']})",
                },
                "relation_type": "thematic_parallel",
                "confidence": 1.0,
                "scholarly_source": "Scan-verified Featured Passage citation",
            })

    return {
        "version": "1.0.0",
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "links": links,
    }
