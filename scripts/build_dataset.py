#!/usr/bin/env python3
"""
Build structured chapter-level JSON datasets for:
Maktabah Maftoohah — Najm al-Muhtadi wa Rajm al-Mu'tadi (نجم المهتدي ورجم المعتدي)
Author: Imam Fakhruddin Ibn al-Mu'allim al-Qurashi al-Dimashqi al-Shafi'i (660-725 AH)

Source:
  Digitized 2-volume edition (Dar al-Taqwa, Damascus, 1440 AH / 2019 CE,
  ed. Bilal Muhammad Hatim al-Saqqa; based on Autograph MS & BnF Paris Arabe 638)
  via Internet Archive (identifier: njmmuhtdi).

Invariant:
  Strictly deterministic extraction and whitespace/margin-artifact cleanup only.
  Zero text generation or fabrication. UTF-8 without BOM.
  Printed page mapping verified directly against Archive.org page scans:
    printed_page = leaf + 1 for both Volume 1 (nmrm1) and Volume 2 (nmrm2).
"""

import argparse
import gzip
import json
import os
import re
import urllib.request
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = PROJECT_ROOT / "data"
CHAPTERS_DIR = DATA_DIR / "chapters"

ARCHIVE_ITEM = "njmmuhtdi"
REQUIRED_FILES = [
    "nmrm1_hocr_pageindex.json.gz",
    "nmrm1_hocr_searchtext.txt.gz",
    "nmrm2_hocr_pageindex.json.gz",
    "nmrm2_hocr_searchtext.txt.gz",
]


def make_scan_image_url(vol: int, leaf: int, width: int = 1000) -> str:
    """Official Internet Archive IIIF Image API v2 URL for a volume leaf scan."""
    file_id = f"nmrm{vol}"
    return (
        f"https://iiif.archive.org/image/iiif/2/"
        f"{ARCHIVE_ITEM}%2F{file_id}_jp2.zip%2F{file_id}_jp2%2F{file_id}_{leaf:04d}.jp2"
        f"/full/{width},/0/default.jpg"
    )


def make_bookreader_url(vol: int, leaf: int) -> str:
    """Direct Internet Archive BookReader URL for a volume leaf."""
    return f"https://archive.org/details/{ARCHIVE_ITEM}/nmrm{vol}/page/n{leaf}/mode/1up"


# Verified chapter boundaries across Vol. 1 (leaves 52..619) and Vol. 2 (leaves 5..541)
# Verified directly against Dar al-Taqwa (2019) scans: printed_page = leaf + 1 in both volumes.
CHAPTER_DEFS = [
    {
        "number": 0,
        "slug": "muqaddimah",
        "title_ar": "مقدمة الكتاب وخطبته ومنهج المؤلف",
        "title_ms": "Mukadimah, Khutbah Kitab & Manhaj Pengarang",
        "title_en": "Introduction, Opening Address & Author's Methodology",
        "summary_ms": "Khutbah pembukaan memuji Allah dengan sifat kesempurnaan dan tanzih, sebab penulisan kitab, usaha kerajaan al-Malik al-Nasir memelihara akidah, perbincangan awal mengenai Kalamullah, serta pelan penyusunan 16 bab.",
        "summary_en": "Opening praise affirming divine transcendence (tanzih), context of authorship in Damascus, deliberations on the Speech of Allah, and the author's structural roadmap of the 16 chapters.",
        "themes": ["Tanzih", "Khutbah al-Kitab", "Manhaj 16 Bab", "Kalamullah"],
        "ranges": [(1, 52, 142)],
    },
    {
        "number": 1,
        "slug": "bab-01",
        "title_ar": "الباب الأول: فيما يؤيد التأويل من جهة النقل",
        "title_ms": "Bab 1: Dalil-dalil Naqli yang Mengukuhkan Takwil",
        "title_en": "Chapter 1: Scriptural (Naqli) Evidences Supporting Ta'wil",
        "summary_ms": "Himpunan ayat al-Quran dan hadis Nabawi yang secara jelas memerlukan takwil menurut kaedah bahasa Arab serta hikmah kewujudan nas mutasyabihat.",
        "summary_en": "Scriptural verses from the Quran and Prophetic narrations whose meanings require figurative interpretation (ta'wil), along with the wisdom behind mutashabihat texts.",
        "themes": ["Dalil Naqli", "Ta'wil", "Al-Quran", "Sunnah"],
        "ranges": [(1, 144, 179)],
    },
    {
        "number": 2,
        "slug": "bab-02",
        "title_ar": "الباب الثاني: فيما يؤيد التأويل من جهة العقل",
        "title_ms": "Bab 2: Dalil-dalil Aqli yang Mengukuhkan Takwil & Ilmu Kalam",
        "title_en": "Chapter 2: Rational ('Aqli) Evidences for Ta'wil and Kalam",
        "summary_ms": "Hujah rasional mengenai keharusan istidlal aqli, kemustahilan tarkib (susunan berjuzuk), arah (jihah) dan jisim pada zat Allah, serta analisis ayat istiwa'.",
        "summary_en": "Rational proofs validating sound theological reasoning, demonstrating the impossibility of composition, spatial direction (jihah), and corporeality for Allah.",
        "themes": ["Dalil Aqli", "Ilmu Kalam", "Nafi Jisim & Jihah", "Ayat Istiwa'"],
        "ranges": [(1, 180, 218)],
    },
    {
        "number": 3,
        "slug": "bab-03",
        "title_ar": "الباب الثالث: فيمن قال بالتأويل من الصحابة والتابعين",
        "title_ms": "Bab 3: Para Sahabat Nabi ﷺ yang Mengamalkan Takwil & Tanzih",
        "title_en": "Chapter 3: Companions (Sahabah) Who Practiced Ta'wil",
        "summary_ms": "Riwayat dan athar daripada kalangan Sahabat agung termasuk Abu Bakar, Uthman, Ali, Ibn Abbas, Ibn Umar, Aisyah, Ibn Mas'ud, Ubayy bin Ka'b, Mu'adh, dan Abu Musa al-Asy'ari.",
        "summary_en": "Documented accounts of leading Companions—including Abu Bakr, 'Uthman, 'Ali, Ibn 'Abbas, Ibn 'Umar, 'A'ishah, Ibn Mas'ud, and Abu Musa al-Ash'ari—applying tanzih and ta'wil.",
        "themes": ["Sahabat", "Athar Salaf", "Ibn Abbas", "Majaz Bahasa Arab"],
        "ranges": [(1, 219, 250)],
    },
    {
        "number": 4,
        "slug": "bab-04",
        "title_ar": "الباب الرابع: فيمن قال بالتأويل من التابعين وتابعيهم",
        "title_ms": "Bab 4: Generasi Tabi'in dalam Takwil dan Pengukuhan Akidah",
        "title_en": "Chapter 4: Successors (Tabi'in) Who Practiced Ta'wil",
        "summary_ms": "Nukilan kalam tokoh-tokoh Tabi'in seperti Sa'id bin Jubair, Sa'id bin al-Musayyib, al-Hasan al-Basri, Mujahid, Umar bin Abdul Aziz, al-Sya'bi, al-Zuhri, dan Ali Zainal Abidin.",
        "summary_en": "Transmissions from prominent Tabi'in scholars such as Sa'id ibn Jubayr, al-Hasan al-Basri, Mujahid, 'Umar ibn 'Abd al-'Aziz, al-Zuhri, and 'Ali Zayn al-'Abidin.",
        "themes": ["Tabi'in", "Mujahid", "Al-Hasan al-Basri", "Umar bin Abdul Aziz"],
        "ranges": [(1, 251, 265)],
    },
    {
        "number": 5,
        "slug": "bab-05",
        "title_ar": "الباب الخامس: في الطبقة الثانية من التابعين وتابعيهم والأئمة الأعلام",
        "title_ms": "Bab 5: Generasi Kedua Tabi'in & Para Imam Muktabar",
        "title_en": "Chapter 5: Second Tier of Early Imams & Scholars of Kalam",
        "summary_ms": "Biografi dan pendirian akidah para imam awal seperti Ja'far al-Sadiq, Abdul Rahman bin Mahdi, Imam al-Syafi'i, al-Karabisi, Ibn Suraij, Imam al-Bukhari, Imam Muslim, dan Imam al-Tabari.",
        "summary_en": "Biographies and theological positions of foundational Imams including Ja'far al-Sadiq, Imam al-Shafi'i, Ibn Surayj, Imam al-Bukhari, Imam Muslim, and Imam al-Tabari.",
        "themes": ["Imam al-Syafi'i", "Imam al-Bukhari", "Imam Muslim", "Imam al-Tabari"],
        "ranges": [(1, 266, 295)],
    },
    {
        "number": 6,
        "slug": "bab-06",
        "title_ar": "الباب السادس: فيمن وافق كلامه في المعارف كلام الأشعري من الصلحاء والأولياء",
        "title_ms": "Bab 6: Tokoh Salihin & Ahli Tasawuf yang Seiring dengan Akidah Tanzih",
        "title_en": "Chapter 6: Righteous Ascetics & Sufis Aligned with Ash'ari Creed",
        "summary_ms": "Kalam ma'rifat dan tauhid daripada tokoh-tokoh tasawuf muktabar termasuk Abu Sulaiman al-Darani, al-Harith al-Muhasibi, Dhu al-Nun al-Misri, al-Junaid al-Baghdadi, Sahl al-Tustari, dan al-Sulami.",
        "summary_en": "Statements on divine transcendence from early spiritual masters including al-Muhasibi, Dhu al-Nun al-Misri, al-Junayd al-Baghdadi, Sahl al-Tustari, and al-Sulami.",
        "themes": ["Tasawuf Sunni", "Al-Junaid", "Al-Muhasibi", "Dhu al-Nun al-Misri"],
        "ranges": [(1, 296, 317)],
    },
    {
        "number": 7,
        "slug": "bab-07",
        "title_ar": "الباب السابع: في فضل أبي الحسن الأشعري رحمه الله",
        "title_ms": "Bab 7: Keutamaan & Jasa Imam Abu al-Hasan al-Asy'ari",
        "title_en": "Chapter 7: Virtues, Scholarship & Legacy of Imam al-Ash'ari",
        "summary_ms": "Biografi Imam Abu al-Hasan al-Asy'ari, zuhud dan keilmuannya, pujian para ulama besar (Risalah al-Baihaqi, Syikayah al-Qusyairi, Ibn Abi Zaid al-Qairawani), serta senarai karangannya.",
        "summary_en": "Biography, asceticism, scholarly defenses (al-Bayhaqi, al-Qushayri, Ibn Abi Zayd al-Qayrawani), and bibliography of Imam Abu al-Hasan al-Ash'ari.",
        "themes": ["Abu al-Hasan al-Asy'ari", "Al-Baihaqi", "Al-Qusyairi", "Karya Akidah"],
        "ranges": [(1, 318, 353)],
    },
    {
        "number": 8,
        "slug": "bab-08",
        "title_ar": "الباب الثامن: في ذكر أتباعه ممن ذكرهم الحافظ ابن عساكر",
        "title_ms": "Bab 8: Tabaqat Ulama Asya'irah yang Direkodkan oleh Ibn 'Asakir",
        "title_en": "Chapter 8: Generations of Ash'ari Scholars Recorded by Ibn 'Asakir",
        "summary_ms": "Empat generasi utama ulama pewaris manhaj Ahlus Sunnah seperti Ibn Khafif, Ibn Furak, al-Isfara'ini, al-Baqillani, Abu Nu'aim, al-Juwaini, al-Khatib al-Baghdadi, al-Qusyairi, dan Abu Ishaq al-Syirazi.",
        "summary_en": "Four primary generations of classical Ash'ari masters including Ibn Furak, al-Baghdadi, al-Juwayni, al-Khatib al-Baghdadi, al-Qushayri, and Abu Ishaq al-Shirazi.",
        "themes": ["Tabaqat", "Ibn 'Asakir", "Ibn Furak", "Al-Qusyairi", "Al-Syirazi"],
        "ranges": [(1, 354, 463)],
    },
    {
        "number": 9,
        "slug": "bab-09",
        "title_ar": "الباب التاسع: في ذكر جماعة لم يذكرهم الحافظ ابن عساكر",
        "title_ms": "Bab 9: Tambahan Biografi Ulama Besar Selepas Ibn 'Asakir",
        "title_en": "Chapter 9: Additional Major Scholars Beyond Ibn 'Asakir's Chronicle",
        "summary_ms": "Ensiklopedia biografi ulama muktabar kurun ke-6 dan ke-7 H merentasi Jilid 1 dan Jilid 2, antaranya al-Maziri, al-Syahrastani, Imam al-Shatibi, Fakhruddin al-Razi, al-Amidi, Ibn al-Hajib, Imam al-Mundhiri, dan Sultanul Ulama al-'Izz ibn 'Abd al-Salam (berserta risalah al-Mulhah).",
        "summary_en": "Extensive biographical chronicle spanning Volumes 1 and 2 covering 6th–7th century AH authorities such as al-Maziri, al-Shatibi, Fakhr al-Din al-Razi, al-Amidi, Ibn al-Hajib, al-Mundhiri, and al-'Izz ibn 'Abd al-Salam.",
        "themes": ["Biografi Ulama", "Fakhruddin al-Razi", "Al-'Izz bin Abd al-Salam", "Al-Mulhah"],
        "ranges": [(1, 464, 619), (2, 5, 117)],
    },
    {
        "number": 10,
        "slug": "bab-10",
        "title_ar": "الباب العاشر: في ذكر العلماء المعاصرين المؤيدين للحق الناصرين",
        "title_ms": "Bab 10: Ulama Sezaman Pengarang yang Mendukung Akidah Ahlus Sunnah",
        "title_en": "Chapter 10: Contemporary Scholars Upholding Orthodox Creed",
        "summary_ms": "Tabaqat ulama besar akhir kurun ke-7 dan awal kurun ke-8 H di Mesir dan Syam, termasuk Imam al-Qarafi, Ibn Khallikan, Ibn al-Munayyir, Imam Ibn Daqiq al-'Id (berserta akidah dan suratnya), Badruddin Ibn Jama'ah, dan Ibn al-Rif'ah.",
        "summary_en": "Scholars of the late 7th and early 8th centuries AH witnessed by the author, including al-Qarafi, Ibn Khallikan, Ibn Daqiq al-'Id (with his creed), Badr al-Din Ibn Jama'ah, and Ibn al-Rif'ah.",
        "themes": ["Ulama Sezaman", "Ibn Daqiq al-'Id", "Al-Qarafi", "Ibn Jama'ah", "Ibn al-Rif'ah"],
        "ranges": [(2, 118, 305)],
    },
    {
        "number": 11,
        "slug": "bab-11",
        "title_ar": "الباب الحادي عشر: في الطعن على رواة أحاديث مناكير وتجريح رجالهم بشهادة العلماء المشاهير",
        "title_ms": "Bab 11: Kritikan Sanad & Jarh terhadap Riwayat-riwayat Mungkar dalam Akidah",
        "title_en": "Chapter 11: Critical Hadith & Narrator Evaluation (Jarh) of Anomalous Reports",
        "summary_ms": "Kaedah muhaddithin menilai riwayat dhaif, mungkar, dan palsu yang dijadikan hujah tajsim, termasuk syarat kesahihan matan dan sanad sebelum takwil, serta kritikan terhadap riwayat terpilih.",
        "summary_en": "Hadith-critical methodology exposing weak and anomalous narrations cited for anthropomorphism, establishing verification rules before interpretation.",
        "themes": ["Ilmu Hadith", "Jarh wa Ta'dil", "Riwayat Mungkar", "Kritikan Sanad"],
        "ranges": [(2, 306, 351)],
    },
    {
        "number": 12,
        "slug": "bab-12",
        "title_ar": "الباب الثاني عشر: جواب السائل على مذهب أهل الحق",
        "title_ms": "Bab 12: Jawapan terhadap Persoalan Kalamullah & Istiwa' Mengikut Ahlus Sunnah",
        "title_en": "Chapter 12: Systematic Replies on Divine Speech (Kalam) & Istiwa'",
        "summary_ms": "Huraian mendalam mengenai al-Kalam al-Nafsi (kalam Allah yang qadim tanpa huruf dan suara), perbezaan antara bacaan (qira'ah) dan yang dibaca (maqru'), ru'yatullah, serta jawapan persoalan istiwa'.",
        "summary_en": "Detailed theological answers on eternal Divine Speech (al-Kalam al-Nafsi), the distinction between recitation and the recited, Beatific Vision, and al-Istiwa'.",
        "themes": ["Kalam Nafsi", "Qira'ah vs Maqru'", "Ru'yatullah", "Istiwa'"],
        "ranges": [(2, 352, 387)],
    },
    {
        "number": 13,
        "slug": "bab-13",
        "title_ar": "الباب الثالث عشر: الإشارة المفهمة إلى تأويل الظواهر الموهمة",
        "title_ms": "Bab 13: Panduan Takwil bagi Lafaz-lafaz Mutasyabihat",
        "title_en": "Chapter 13: Compendium on Interpreting Anthropomorphic-Seeming Expressions",
        "summary_ms": "Huraian takwil para ulama Ahlus Sunnah terhadap lafaz-lafaz seperti al-Yad (tangan), al-Saq (betis), al-Janb, al-'Ayn (mata), al-Wajh (wajah), al-Surah, al-Nafs, al-Ruh, dan al-Dunuw.",
        "summary_en": "Classical Sunni interpretive analyses of expressions such as Yad, Saq, 'Ayn, Wajh, Surah, Nafs, Ruh, and Dunuw in the Quran and Hadith.",
        "themes": ["Mutasyabihat", "Yad & Wajh & 'Ayn", "Kaedah Takwil", "Bahasa Arab"],
        "ranges": [(2, 388, 409)],
    },
    {
        "number": 14,
        "slug": "bab-14",
        "title_ar": "الباب الرابع عشر: ما يؤدي إليه مذهبهم في الفتاوى الأربع التي أفتوا فيها",
        "title_ms": "Bab 14: Analisis Kesan Akidah Terhadap Empat Fatwa & Pembahagian Musyabbihah",
        "title_en": "Chapter 14: Theological Implications & Typology of Anthropomorphists",
        "summary_ms": "Analisis lazim mazhab golongan yang berpegang dengan huruf dan suara qadim serta pembahagian kategori kaum Musyabbihah dalam memahami ayat istiwa' dan zahir nas.",
        "summary_en": "Examination of the theological consequences of attributing eternal letters/sounds and a classification of literalist/anthropomorphist tendencies.",
        "themes": ["Analisis Lazim", "Pembahagian Musyabbihah", "Huruf & Suara"],
        "ranges": [(2, 410, 427)],
    },
    {
        "number": 15,
        "slug": "bab-15",
        "title_ar": "الباب الخامس عشر: فتيا العلماء ممن تقدم إلى زماننا فيهم",
        "title_ms": "Bab 15: Himpunan Fatwa Para Ulama Terdahulu hingga Zaman Pengarang",
        "title_en": "Chapter 15: Compendium of Juristic Verdicts (Fatawa) Across Generations",
        "summary_ms": "Himpunan nukilan dan fatwa muktabar termasuk nukilan Imam al-Nawawi (al-Rawdah) dan Imam Ibn al-Rif'ah (Kifayat al-Nabih) daripada Qadi al-Husayn tentang nas Imam al-Syafi'i (Dar al-Taqwa 2019, Jil. 2 hlm. 430 / rujukan popular hal. 551), serta fatwa Abu Ishaq al-Syirazi, al-Syasyi, al-Hakimi, al-'Izz bin Abd al-Salam, dan Ibn Jama'ah.",
        "summary_en": "Authoritative legal verdicts across centuries—including Imam al-Nawawi's Rawdah and Ibn al-Rif'ah's Kifayat al-Nabih citing Qadi al-Husayn from Imam al-Shafi'i (Dar al-Taqwa 2019, Vol. 2 p. 430 / widely cited as p. 551)—alongside verdicts of al-Shirazi, al-Shashi, al-'Izz ibn 'Abd al-Salam, and Ibn Jama'ah.",
        "themes": ["Fatwa Ulama", "Rujukan Hal. 551", "Nas Imam al-Syafi'i", "Qadi al-Husayn", "Ibn al-Rif'ah"],
        "ranges": [(2, 428, 476)],
    },
    {
        "number": 16,
        "slug": "bab-16",
        "title_ar": "الباب السادس عشر: في التحذير من فئتهم والإنكار على من سلك طريقهم — وفيه ستة فصول",
        "title_ms": "Bab 16: Peringatan, Sejarah Peristiwa & Dokumen Rasmi Pengisytiharan (6 Fasal)",
        "title_en": "Chapter 16: Historical Warnings, Chronicles & Official Records (6 Sections)",
        "summary_ms": "Enam fasal penutup yang merakam peringatan daripada nas, kronologi sejarah konflik akidah dari zaman al-Qusyairi, Fakhruddin al-Razi, dan al-'Izz bin Abd al-Salam, serta catatan dekri rasmi kerajaan Mamluk al-Malik al-Nasir.",
        "summary_en": "Six concluding historical sections documenting scriptural cautions, historical episodes involving al-Qushayri, al-Razi, and al-'Izz ibn 'Abd al-Salam, and Mamluk state decrees under al-Malik al-Nasir.",
        "themes": ["Sejarah Akidah", "Dekri Sultan al-Nasir", "Enam Fasal", "Penutup Kitab"],
        "ranges": [(2, 477, 541)],
    },
]

# Key featured passages:
# - Arabic text transcribed verbatim and verified directly against Dar al-Taqwa (2019) scans via Archive.org (njmmuhtdi).
# - Malay (MS) & English (EN) translations are explicitly attributed as AI-assisted and pending scholarly review.
FEATURED_PASSAGES = [
    {
        "id": "hal-551-nas-shafii",
        "chapter": 15,
        "volume": 2,
        "print_page": 430,
        "leaf": 429,
        "ms_citation": "Dar al-Taqwa (2019): Jil. 2, hlm. 430 · Rujukan popular: hal. 551",
        "ms_citation_en": "Dar al-Taqwa (2019): Vol. 2, p. 430 · Commonly cited as p. 551",
        "title_ar": "نقل القاضي الحسين عن نص الإمام الشافعي في التنزيه ونفي الجلوس على العرش",
        "title_ms": "Nukilan Qadi al-Husayn daripada Nas Imam al-Syafi'i tentang Tanzih & Penafian Duduk di Atas Arasy (Hal. 551 / Jil. 2 Hlm. 430)",
        "title_en": "Qadi al-Husayn's Transmission from Imam al-Shafi'i on Divine Transcendence (Cited as p. 551 / Vol. 2 p. 430)",
        "badge_ms": "Rujukan Utama — Hal. 551 (Jil. 2, Hlm. 430)",
        "badge_en": "Key Citation — p. 551 (Vol. 2, p. 430)",
        "arabic": "ونقلَ الشيخُ محيي الدينِ النواويُّ رضيَ اللهُ عنهُ في كتابِهِ « الروضةِ » عنِ الشيخِ أبي حامدٍ ومَنْ تابَعَهَ : أنَّهُم جزموا بردِّ شهادةِ أهلِ الأهواءِ ، وحملوا نصَّ الشافعيِّ رضيَ اللهُ عنهُ حيثُ قالَ : ( أقبلُ شهادةَ أهلِ الأهواءِ ) على المخالفينَ في الفروعِ ، وقالوا : هؤلاءِ أولى بردِّ الشهادةِ مِنَ الفسقةِ .\n\nونقلَ الشيخُ الإمامُ أقضى القضاةِ نجمُ الدينِ في كتابِهِ المُسمَّى : « كفايةَ النبيهِ في شرحِ التنبيهِ » في قولِ الشيخِ أبي إسحاقَ رضيَ اللهُ عنهُ في ( بابِ صفةِ الأئمَّةِ ) : ( ولا تجوزُ الصلاةُ خلفَ كافرٍ ) : ( لأنَّهُ لا صلاةَ لهُ ، وكيفَ يُقتدى بهِ ؟! ) ، قالَ : ( وهـٰذا ينظمُ مَنْ كُفرُهُ مُجمَعٌ عليهِ ومَنْ كفَّرْناهُ مِنْ أهلِ القبلةِ ؛ كالقائلينَ بخلقِ القرآنِ ، وبأنَّهُ لا يعلمُ المعدوماتِ قبلَ وجودِها ، ومَنْ لا يؤمنُ بالقدرِ ، وكذا مَنْ يعتقدُ أنَّ اللهَ جالسٌ على العرشِ ، كما حكاهُ القاضي الحسينُ هنا عن نصِّ الشافعيِّ رضيَ اللهُ عنهُ ) .",
        "translation_ms": "Syeikh Muhyiddin al-Nawawi r.a. menukilkan dalam kitabnya al-Rawdah daripada Syeikh Abu Hamid dan sesiapa yang mengikutinya bahawa mereka menegaskan penolakan kesaksian golongan ahli ahwa' (hawa nafsu/bid'ah), dan mereka memahami nas Imam al-Syafi'i r.a. ketika beliau berkata: ('Aku menerima kesaksian ahli ahwa'') merujuk kepada mereka yang berbeza pandangan dalam masalah furu' (cabang). Mereka berkata: golongan ini lebih utama ditolak kesaksiannya berbanding orang fasiq.\n\nDan Syeikh al-Imam Aqda al-Qudat Najmuddin [Ibn al-Rif'ah] menukilkan dalam kitabnya yang bernama Kifayat al-Nabih fi Syarh al-Tanbih ketika menghuraikan kata-kata Syeikh Abu Ishaq [al-Syirazi] r.a. pada (Bab Sifat Para Imam): ('Tidak sah solat di belakang orang kafir'): ('kerana tiada solat baginya, maka bagaimana boleh diikuti [sebagai imam]?!'). Beliau berkata: 'Hukum ini merangkumi golongan yang disepakati kekufurannya serta golongan daripada ahli kiblat yang kami hukumkan kufur, seperti mereka yang mengatakan al-Quran itu makhluk, bahawa Allah tidak mengetahui perkara yang tiada sebelum kewujudannya, orang yang tidak beriman dengan qadar, dan demikian juga orang yang beriktikad bahawa Allah duduk di atas Arasy — sebagaimana yang diriwayatkan oleh al-Qadi al-Husayn di sini daripada nas Imam al-Syafi'i r.a.'",
        "translation_en": "Shaykh Muhyi al-Din al-Nawawi (may Allah be pleased with him) transmitted in his book al-Rawdah from Shaykh Abu Hamid and those who followed him that they decisively rejected the testimony of the people of heterodox caprice (ahl al-ahwa'), interpreting Imam al-Shafi'i's statement ('I accept the testimony of the people of caprice') as referring to differences in secondary legal branches (furu'). They said: these are even more deserving of having their testimony rejected than open transgressors (fasaqah).\n\nAnd Shaykh al-Imam Aqda al-Qudat Najm al-Din [Ibn al-Rif'ah] transmitted in his book Kifayat al-Nabih fi Sharh al-Tanbih, commenting on Shaykh Abu Ishaq [al-Shirazi]'s words in the Chapter on the Qualities of Prayer Leaders ('Prayer behind a disbeliever is invalid'): ('because he has no valid prayer, so how could he be followed?!'). He stated: 'This encompasses those whose disbelief is agreed upon by consensus as well as those of the people of the Qiblah whom we judge as disbelievers—such as those who claim the Quran is created, or that Allah does not know non-existent things before their existence, or those who reject divine decree (qadar), and likewise whoever believes that Allah is seated upon the Throne, as narrated here by al-Qadi al-Husayn from the explicit text of Imam al-Shafi'i (may Allah be pleased with him).'",
        "transcription_source": "Dar al-Taqwa (2019), Vol. 2, p. 430 (Archive.org njmmuhtdi, scan nmrm2_0429.jp2)",
        "verification_status": "scan_verified",
        "verified_date": "2026-12-05",
        "translation_type": "ai_assisted_translation",
        "translation_review_status": "pending_scholarly_review",
        "translation_source_ms": "Terjemahan berbantu AI (Maktabah Maftoohah) — menunggu semakan sarjana",
        "translation_source_en": "AI-assisted translation (Maktabah Maftoohah) — pending scholarly review",
        "provenance_note_ms": "Disemak terus pada imbasan cetakan Dar al-Taqwa (2019), Bab 15, Jil. 2, hlm. 430 (daun imbasan 429). Nota kaki muhaqqiq pada halaman asal merujuk: Rawdat al-Talibin (11/240) & Kifayat al-Nabih (4/24). Catatan rujukan Nusantara sering menyebut 'hal. 551' merujuk penomboran manuskrip/petikan sekunder terdahulu; sila rujuk imbasan asal cetakan 2019 melalui butang Lihat Imbasan.",
        "provenance_note_en": "Verified directly against the Dar al-Taqwa (2019) print scan, Chapter 15, Vol. 2, p. 430 (scan leaf 429). Editor's footnotes on the printed page cite Rawdat al-Talibin (11/240) and Kifayat al-Nabih (4/24). Secondary citations in Nusantara discourse frequently refer to 'p. 551' from earlier manuscript/citation pagination; verify directly against the linked 2019 page scan."
    },
    {
        "id": "muqaddimah-khutbah-tanzih",
        "chapter": 0,
        "volume": 1,
        "print_page": 54,
        "leaf": 53,
        "ms_citation": "Dar al-Taqwa (2019): Jil. 1, hlm. 53–54",
        "ms_citation_en": "Dar al-Taqwa (2019): Vol. 1, pp. 53–54",
        "title_ar": "خطبة الكتاب وتقرير عقيدة التنزيه عن التحيز والحد والشكل والمقدار",
        "title_ms": "Khutbah Pembukaan Kitab: Penegasan Akidah Tanzih Allah SWT",
        "title_en": "Opening Address: Affirming Divine Transcendence Above Space, Limit & Form",
        "badge_ms": "Mukadimah — Jil. 1, Hlm. 53–54",
        "badge_en": "Introduction — Vol. 1, pp. 53–54",
        "arabic": "الحمدُ للهِ السابقِ قِدَمُ ذاتِهِ وصفاتِ ذاتِهِ ، المُتناسِقِ نِعَمُ هِباتِهِ وصِلاتِهِ ، الحيِّ بحياةٍ قديمةٍ أزليَّتُها وأبديَّتُها عُلِمَتا وما جُحِدَتا ... البصيرِ لا بحَدَقَةٍ وطَرْفٍ ، المُتكلِّمِ لا بصوتٍ وحَرْفٍ .\n\nاستوى على العرشِ لا بتحيُّزٍ كمَقَالِ الضالِّ ، تنزَّهَ عنِ استقرارِ المُتحيِّزِ وحالِ الحالِّ ، جلَّ عن مُمَاسَّةِ الأَحْيازِ وإحاطةِ الأقطارِ ، وتعالى عنِ الحدِّ والشكلِ والمِقْدارِ ، لا تُدرِكُهُ الأبصارُ وهوَ يُدرِكُ الأبصارَ ، وهوَ اللطيفُ الخبيرُ .\n\nفسبحانَ مَنْ حَجَبَ الخَلْقَ عن معرفةِ كُنْهِ ذاتِهِ ، وهداهُم إلى وَحْدانيَّتِهِ بدلائلِ مصنوعاتِهِ !! فعرفُوا ما مَنَّ عليهِم بمعرفتِهِ مِنْ ذاتِهِ وصفتِهِ ، واعترفُوا بالعَجْزِ عن حقِّهِ وحقيقتِهِ ؛ فكلُّ ما صوَّرَهُ الفهمُ ، أو قدَّرَهُ الوهمُ ، أو خطَرَ بخاطرٍ مِنْ ذلكَ .. فاللهُ بخلافِهِ .",
        "translation_ms": "Segala puji bagi Allah yang mendahului qidam Zat-Nya dan sifat-sifat Zat-Nya, yang tersusun rapi nikmat kurniaan dan pemberian-Nya, Yang Maha Hidup dengan kehidupan yang qadim yang diketahui keazalian dan keabadiannya serta tidak diingkari ... Yang Maha Melihat bukan dengan anak mata dan kelopak, Yang Maha Berkata-kata bukan dengan suara dan huruf.\n\nDia beristiwa' di atas Arasy bukan dengan menempati ruang (tahayyuz) sebagaimana ucapan orang yang sesat; Maha Suci daripada menetap seperti makhluk yang beruang dan keadaan sesuatu yang menempati tempat; Maha Agung daripada bersentuhan dengan ruang-ruang (mumaassat al-ahyaz) dan dilingkungi penjuru; serta Maha Tinggi daripada batasan (hadd), bentuk (syakl), dan ukuran (miqdar). Dia tidak dapat dicapai oleh penglihatan mata, sedangkan Dia mengetahui segala penglihatan, dan Dialah Yang Maha Halus lagi Maha Mengetahui.\n\nMaha Suci Tuhan yang menghijab makhluk daripada mengetahui hakikat (kunh) Zat-Nya, dan memberi petunjuk kepada mereka menuju keesaan-Nya melalui dalil-dalil ciptaan-Nya! Maka mereka mengenali apa yang dikurniakan-Nya daripada makrifat Zat dan sifat-Nya, serta mengakui kelemahan untuk meliputi hak dan hakikat-Nya; maka segala apa yang digambarkan oleh kefahaman, atau diukur oleh khayalan, atau terlintas di hati daripada hal demikian — maka Allah berbeza daripadanya.",
        "translation_en": "Praise be to Allah, whose Essence and Attributes are eternal without beginning, whose bounties and favors flow in harmony, the Living with an eternal life whose pre-eternity and everlastingness are known and undenied ... the All-Seeing without pupil or eyelid, the Speaking without sound or letter.\n\nHe established Himself over the Throne without spatial occupation (tahayyuz) as claimed by the misguided; transcendent above settling in space or inhering in place; exalted above contact with spatial dimensions (mumassat al-ahyaz) and enclosure by boundaries; and exalted beyond limit (hadd), shape (shakl), and measure (miqdar). Vision perceives Him not, yet He perceives all vision, and He is the Subtle, the All-Aware.\n\nGlory be to Him who veiled creation from comprehending the quiddity (kunh) of His Essence, yet guided them to His Oneness through the proofs of His handiwork! So they came to know what He graciously revealed to them of His Essence and Attributes, while confessing their inability to encompass His due and reality; for whatever the intellect pictures, or the imagination estimates, or crosses the mind in that regard—Allah is other than it.",
        "transcription_source": "Dar al-Taqwa (2019), Vol. 1, pp. 53–54 (Archive.org njmmuhtdi, scans nmrm1_0052.jp2 & nmrm1_0053.jp2)",
        "verification_status": "scan_verified",
        "verified_date": "2026-12-05",
        "translation_type": "ai_assisted_translation",
        "translation_review_status": "pending_scholarly_review",
        "translation_source_ms": "Terjemahan berbantu AI (Maktabah Maftoohah) — menunggu semakan sarjana",
        "translation_source_en": "AI-assisted translation (Maktabah Maftoohah) — pending scholarly review",
        "provenance_note_ms": "Disemak terus pada imbasan cetakan Dar al-Taqwa (2019), Mukadimah (Khutbat al-Kitab), Jil. 1, hlm. 53–54 (daun imbasan 52–53).",
        "provenance_note_en": "Verified directly against the Dar al-Taqwa (2019) print scans, Opening Address (Khutbat al-Kitab), Vol. 1, pp. 53–54 (scan leaves 52–53)."
    },
    {
        "id": "muqaddimah-manhaj-16-bab",
        "chapter": 0,
        "volume": 1,
        "print_page": 140,
        "leaf": 139,
        "ms_citation": "Dar al-Taqwa (2019): Jil. 1, hlm. 140–141",
        "ms_citation_en": "Dar al-Taqwa (2019): Vol. 1, pp. 140–141",
        "title_ar": "منهج المؤلف إجمالاً في تأليف كتاب نجم المهتدي وتبويبه في ستة عشر باباً",
        "title_ms": "Manhaj Penyusunan Kitab: Gabungan Dalil Aqli & Naqli dalam 16 Bab",
        "title_en": "Author's Methodology: Harmonizing Reason & Revelation Across 16 Chapters",
        "badge_ms": "Mukadimah — Jil. 1, Hlm. 140–141",
        "badge_en": "Introduction — Vol. 1, pp. 140–141",
        "arabic": "فألَّفتُ هـٰذا الكتابَ لإيلافِهِم ، سالكاً طريقةً بينَ طريقينِ ، جامعاً شَتاتَ الفريقينِ ، مُستضيئاً بإشراقِ شمسِ العقولِ ، مُستهدياً بأدلَّةِ المنقولِ ، مُسمِّياً لسالكِ هـٰذهِ الطريقةِ مَنْ وافقَهُ عليها مِنَ الأئمَّةِ ، ورافقَهُ فيها مِنْ علماءِ الأُمَّةِ ، ناعياً على مَنْ خالفها فغوى ، ناوياً الخيرَ ولكلِّ عبدٍ ما نوى .\n\nوبوَّبتُهُ أبواباً ... وسمَّيتُهُ : « نجم المهتدي ورجم المعتدي » . وجرَّدتُهُ عنِ الأسانيدِ ، وإنْ كانَ أكثرُ ما فيهِ مِنَ المسانيدِ ؛ خِيفةَ الإطالةِ على مُطالِعِهِ ، وإسراعاً بظهورِ النورِ مِنْ مَطالِعِهِ .",
        "translation_ms": "Maka aku menyusun kitab ini demi menghimpunkan dan menautkan hati mereka, menempuh jalan pertengahan antara dua manhaj, menghimpunkan hujah yang terserak daripada dua pihak, bernaung di bawah sinar matahari akal yang sihat serta berpandukan dalil-dalil naqli; aku menamakan bagi penempuh jalan ini para imam yang sependapat dengannya serta para ulama umat yang mengiringinya, sambil menegur golongan yang menyelisihinya hingga sesat — dengan niat kebaikan, dan bagi setiap hamba apa yang diniatkannya.\n\nAku menyusunnya dalam bab-bab [16 bab] ... dan aku menamakannya: 'Najm al-Muhtadi wa Rajm al-Mu'tadi'. Aku meringkaskannya daripada sanad-sanad, walaupun kebanyakannya bersumberkan kitab-kitab musnad, kerana khuatir terlalu panjang bagi penelaahnya serta demi menyegerakan terpancarnya cahaya daripada tempat terbitnya.",
        "translation_en": "So I composed this book to unite their hearts, treading a balanced path between two approaches, gathering the scattered proofs of both sides, illuminated by the radiance of the sun of sound intellect and guided by transmitted scriptural evidences, naming for the traveler of this path the Imams who agreed upon it and the scholars of the Ummah who accompanied it, while admonishing those who opposed it and went astray—intending good, for every servant receives what he intends.\n\nI organized it into chapters [16 chapters] ... and named it: 'Najm al-Muhtadi wa Rajm al-Mu'tadi'. I stripped it of full chains of transmission, even though most of what it contains comes from musnad collections, out of concern against undue length for its reader and to hasten the emergence of its light from its horizons.",
        "transcription_source": "Dar al-Taqwa (2019), Vol. 1, pp. 140–141 (Archive.org njmmuhtdi, scans nmrm1_0139.jp2 & nmrm1_0140.jp2)",
        "verification_status": "scan_verified",
        "verified_date": "2026-12-05",
        "translation_type": "ai_assisted_translation",
        "translation_review_status": "pending_scholarly_review",
        "translation_source_ms": "Terjemahan berbantu AI (Maktabah Maftoohah) — menunggu semakan sarjana",
        "translation_source_en": "AI-assisted translation (Maktabah Maftoohah) — pending scholarly review",
        "provenance_note_ms": "Disemak terus pada imbasan cetakan Dar al-Taqwa (2019), Mukadimah (Manhaj al-Mu'allif), Jil. 1, hlm. 140–141 (daun imbasan 139–140).",
        "provenance_note_en": "Verified directly against the Dar al-Taqwa (2019) print scans, Author's Methodology, Vol. 1, pp. 140–141 (scan leaves 139–140)."
    },
    {
        "id": "bab-12-kalamullah",
        "chapter": 12,
        "volume": 2,
        "print_page": 353,
        "leaf": 352,
        "ms_citation": "Dar al-Taqwa (2019): Jil. 2, hlm. 353",
        "ms_citation_en": "Dar al-Taqwa (2019): Vol. 2, p. 353",
        "title_ar": "مفتتح الباب الثاني عشر: جواب السائل على مذهب أهل الحق في مسألة الكلام",
        "title_ms": "Pembukaan Bab 12: Kaedah Menjawab Persoalan Kalamullah & Mushaf",
        "title_en": "Opening of Chapter 12: Methodological Reply on Divine Speech & the Mushaf",
        "badge_ms": "Bab 12 — Jil. 2, Hlm. 353",
        "badge_en": "Chapter 12 — Vol. 2, p. 353",
        "arabic": "اعلمْ أرشدَنا اللهُ وإيَّاكَ : أنَّكَ سألتَ عن أربعِ مسائلَ : إحداها : أنَّ ما بينَ الدَّفَّتينِ هل هوَ كلامُ اللهِ القديمُ ، أو هوَ عبارةٌ عنهُ ؟ وهل هوَ حادثٌ أو قديمٌ ؟ وهل كلامُ اللهِ بحرفٍ وصوتٍ ؟ والمادةُ في هـٰذهِ الأسولةِ كلِّها واللهِ واحدةٌ .\n\nفالجوابُ وباللهِ التوفيقُ وهوَ أعلمُ بالصوابِ : أنْ نقولَ : إنَّا لا نحكمُ بحقيقةٍ على حقيقةٍ إلا بعدَ تصوُّرِهما ؛ فإنَّ التصديقَ فرعُ التصوُّرِ ، فاعرفْ أوَّلاً حقيقةَ الكلامِ ، ثمَّ على ماذا يُطلَقُ بالإضافةِ إلينا ، ثمَّ بالإضافةِ إلى اللهِ تعالى ، ثمَّ بعدَ ذلكَ تصلُ إلى المعنى الذي اقتضى إطلاقَهُ على ما بينَ الدَّفَّتينِ ، وحينئذٍ يتَّضِحُ لكَ ما سألتَ عنهُ .",
        "translation_ms": "Ketahuilah — semoga Allah membimbing kami dan engkau — bahawa engkau telah bertanya mengenai empat permasalahan. Salah satunya: apakah yang tertulis di antara dua kulit mushaf itu adalah Kalam Allah yang qadim itu sendiri, ataupun ungkapan ('ibarah) daripadanya? Adakah ia baharu (hadith) atau qadim? Dan adakah Kalam Allah berupa huruf dan suara? Demi Allah, inti perbahasan dalam semua soalan ini adalah satu.\n\nMaka jawapannya — dengan taufik daripada Allah dan Dialah Yang Maha Mengetahui kebenaran — ialah kami katakan: sesungguhnya kita tidak menghukum sesuatu hakikat ke atas hakikat yang lain melainkan setelah memahami gambaran (tasawwur) kedua-duanya; kerana penetapan hukum (tasdiq) merupakan cabang daripada kefahaman konsep (tasawwur). Maka ketahuilah dahulu hakikat 'kalam', kemudian kepada apa istilah itu digunakan apabila dinisbahkan kepada kita, kemudian apabila dinisbahkan kepada Allah Taala; setelah itu barulah engkau akan sampai kepada makna yang menuntut penggunaannya terhadap apa yang ada di antara dua kulit mushaf, dan ketika itulah akan jelas bagimu apa yang engkau tanyakan.",
        "translation_en": "Know—may Allah guide us and you—that you have asked concerning four questions. The first of them: is what lies between the two covers of the Mushaf the eternal Speech of Allah itself, or an expression ('ibarah) of it? Is it originated (hadith) or eternal (qadim)? And is the Speech of Allah composed of letter and sound? By Allah, the core subject matter of all these questions is one and the same.\n\nThe answer—by Allah's granting of success, and He knows best what is right—is to say: we do not judge one reality by another until after conceiving both of them, for assent (tasdiq) is a branch of conceptualization (tasawwur). Therefore, first understand the reality of 'speech' (kalam), then what it is applied to in relation to us, then in relation to Allah the Exalted; only after that will you arrive at the meaning that warrants applying it to what lies between the two covers, and at that point what you asked about will become clear to you.",
        "transcription_source": "Dar al-Taqwa (2019), Vol. 2, p. 353 (Archive.org njmmuhtdi, scan nmrm2_0352.jp2)",
        "verification_status": "scan_verified",
        "verified_date": "2026-12-05",
        "translation_type": "ai_assisted_translation",
        "translation_review_status": "pending_scholarly_review",
        "translation_source_ms": "Terjemahan berbantu AI (Maktabah Maftoohah) — menunggu semakan sarjana",
        "translation_source_en": "AI-assisted translation (Maktabah Maftoohah) — pending scholarly review",
        "provenance_note_ms": "Disemak terus pada imbasan cetakan Dar al-Taqwa (2019), pembukaan Bab 12, Jil. 2, hlm. 353 (daun imbasan 352).",
        "provenance_note_en": "Verified directly against the Dar al-Taqwa (2019) print scan, opening of Chapter 12, Vol. 2, p. 353 (scan leaf 352)."
    },
    {
        "id": "bab-13-tawil-mutasyabihat",
        "chapter": 13,
        "volume": 2,
        "print_page": 389,
        "leaf": 388,
        "ms_citation": "Dar al-Taqwa (2019): Jil. 2, hlm. 389",
        "ms_citation_en": "Dar al-Taqwa (2019): Vol. 2, p. 389",
        "title_ar": "مفتتح الباب الثالث عشر: الإشارة المفهمة إلى تأويل الظواهر الموهمة",
        "title_ms": "Pembukaan Bab 13: Hikmah Pengungkapan Mutasyabihat & Takwil Nas Zahir",
        "title_en": "Opening of Chapter 13: Wisdom of Mutashabihat Expressions & Ta'wil",
        "badge_ms": "Bab 13 — Jil. 2, Hlm. 389",
        "badge_en": "Chapter 13 — Vol. 2, p. 389",
        "arabic": "هـٰذا بابٌ أذكرُ فيهِ تأويلاتِ ظواهرِ آيٍ في كتابِ اللهِ ، وأحاديثَ وردَتْ عن رسولِ اللهِ ليسَ في رجالِها علَّةٌ ولا في متونِها ، يحتاجُ ظاهرُها إلى تأويلٍ .\n\nفإنْ قالَ سائلٌ : ما الحكمةُ في العدولِ عنِ الباطنِ السالمِ عنِ التأويلِ إلى الظاهرِ المُؤوَّلِ ؟ وهلا ذُكِرَ ذلكَ أوَّلاً . فالجوابُ عنهُ : أنَّ سيِّدَنا رسولَ اللهِ صلَّى اللهُ عليهِ وسلَّمَ بُعِثَ مُعلِّماً مُبيِّناً ؛ قالَ اللهُ تعالى : ﴿ وَأَنزَلْنَا إِلَيْكَ الذِّكْرَ لِتُبَيِّنَ لِلنَّاسِ مَا نُزِّلَ إِلَيْهِمْ ﴾ [النحل : ٤٤] ، وذلكَ على مقتضى ما اطَّردَ في الحكمةِ الإلهيَّةِ ؛ قالَ اللهُ تعالى : ﴿ وَمَا أَرْسَلْنَا مِن رَّسُولٍ إِلَّا بِلِسَانِ قَوْمِهِ لِيُبَيِّنَ لَهُمْ ﴾ [إبراهيم : ٤] .",
        "translation_ms": "Ini ialah satu bab yang aku sebutkan di dalamnya takwil-takwil bagi zahir beberapa ayat dalam Kitab Allah, dan hadis-hadis yang diriwayatkan daripada Rasulullah yang tiada kecacatan pada perawinya mahupun pada matannya, yang zahirnya memerlukan takwil.\n\nSekiranya seseorang bertanya: apakah hikmah beralih daripada ungkapan makna batin yang tidak memerlukan takwil kepada zahir lafaz yang ditakwilkan? Mengapakah makna tersebut tidak disebutkan sejak awal? Jawapannya: sesungguhnya junjungan kita Rasulullah ﷺ diutuskan sebagai pengajar lagi pemberi penjelasan; firman Allah Taala: 'Dan Kami turunkan kepadamu al-Quran agar engkau menerangkan kepada umat manusia apa yang telah diturunkan kepada mereka' [al-Nahl: 44]. Hal ini selari dengan sunnah kebijaksanaan Ilahi; firman Allah Taala: 'Dan tidaklah Kami mengutuskan seorang rasul pun melainkan dengan bahasa kaumnya agar ia dapat memberi penjelasan kepada mereka' [Ibrahim: 4].",
        "translation_en": "This is a chapter in which I mention interpretations (ta'wilat) of the outward wordings of verses in the Book of Allah, and hadiths transmitted from the Messenger of Allah having no defect in their narrators nor in their texts, whose outward expressions require interpretation.\n\nIf a questioner asks: what is the wisdom in turning from an inner phrasing free of needing interpretation to an outward wording that requires interpretation—why was the former not stated directly? The answer is that our master the Messenger of Allah ﷺ was sent as a teacher and clarifier; Allah the Exalted said: 'And We revealed to you the Reminder that you may make clear to the people what was sent down to them' [al-Nahl: 44], in accordance with the consistent pattern of divine wisdom; Allah the Exalted said: 'And We did not send any messenger except in the language of his people to state clearly for them' [Ibrahim: 4].",
        "transcription_source": "Dar al-Taqwa (2019), Vol. 2, p. 389 (Archive.org njmmuhtdi, scan nmrm2_0388.jp2)",
        "verification_status": "scan_verified",
        "verified_date": "2026-12-05",
        "translation_type": "ai_assisted_translation",
        "translation_review_status": "pending_scholarly_review",
        "translation_source_ms": "Terjemahan berbantu AI (Maktabah Maftoohah) — menunggu semakan sarjana",
        "translation_source_en": "AI-assisted translation (Maktabah Maftoohah) — pending scholarly review",
        "provenance_note_ms": "Disemak terus pada imbasan cetakan Dar al-Taqwa (2019), pembukaan Bab 13, Jil. 2, hlm. 389 (daun imbasan 388).",
        "provenance_note_en": "Verified directly against the Dar al-Taqwa (2019) print scan, opening of Chapter 13, Vol. 2, p. 389 (scan leaf 388)."
    }
]


def find_source_dir() -> Path:
    """Locate downloaded Archive.org files in scratch or local cache, downloading if missing."""
    candidates = [
        Path(os.environ.get("NAJM_SRC_DIR", "")) if os.environ.get("NAJM_SRC_DIR") else None,
        PROJECT_ROOT / "scratch",
    ]
    for c in candidates:
        if c and c.exists() and all((c / fn).exists() for fn in REQUIRED_FILES):
            return c

    cache_dir = PROJECT_ROOT / "scratch"
    cache_dir.mkdir(parents=True, exist_ok=True)
    for fn in REQUIRED_FILES:
        out = cache_dir / fn
        if not out.exists():
            url = f"https://archive.org/download/{ARCHIVE_ITEM}/{fn}"
            print(f"Downloading {url} ...")
            req = urllib.request.Request(url, headers={"User-Agent": "MaktabahMaftoohah/1.0"})
            with urllib.request.urlopen(req, timeout=60) as resp, open(out, "wb") as f:
                f.write(resp.read())
    return cache_dir


ARABIC_CHAR_RE = re.compile(r"[\u0600-\u06FF]")
ARABIC_LETTER_RE = re.compile(r"[\u0621-\u064A]")
DIGIT_RE = re.compile(r"[0-9٠-٩]")
ONLY_NOISE_RE = re.compile(r"^[\d\s\.,:;!?\-\+_=*\/\\|()\[\]{}<>'\"«»٠-٩،؛؟ـ\u200f\u200e]+$")


def clean_ocr_page(raw: str) -> str:
    """
    Deterministic, non-generative OCR artifact cleanup:
    - Removes lines that contain zero Arabic letters (isolated scanner digits/symbols)
    - Removes standalone 1-2 char Latin/digit noise lines
    - Normalizes excessive blank lines and trailing whitespace
    Never invents or substitutes Arabic words.
    """
    if not raw:
        return ""
    cleaned_lines = []
    for line in raw.splitlines():
        s = line.strip()
        if not s:
            continue
        if ONLY_NOISE_RE.match(s):
            continue
        ar_chars = ARABIC_CHAR_RE.findall(s)
        if len(ar_chars) <= 2 and len(s) <= 12:
            continue
        s = s.replace("\u200f", "").replace("\u200e", "").strip()
        if s:
            cleaned_lines.append(s)
    return "\n".join(cleaned_lines)


def classify_ocr_page(text: str) -> tuple[str, str]:
    """
    Classify a page deterministically as ('text', 'ocr_raw') or
    ('title_or_divider', 'ocr_unreadable') when the hOCR stream is mostly
    ornamental chapter-divider graphics or scanner noise.
    """
    stripped = (text or "").strip()
    ar_letters = len(ARABIC_LETTER_RE.findall(stripped))
    digits = len(DIGIT_RE.findall(stripped))
    if len(stripped) < 120 or ar_letters < 45 or (ar_letters > 0 and digits / ar_letters > 0.35):
        return ("title_or_divider", "ocr_unreadable")
    return ("text", "ocr_raw")


def load_volume_pages(src_dir: Path, vol: int):
    idx_path = src_dir / f"nmrm{vol}_hocr_pageindex.json.gz"
    txt_path = src_dir / f"nmrm{vol}_hocr_searchtext.txt.gz"
    with gzip.open(idx_path, "rt", encoding="utf-8") as f:
        idx = json.load(f)
    with gzip.open(txt_path, "rt", encoding="utf-8") as f:
        txt = f.read()
    return idx, txt


def build_pages_from_existing(chapter_num: int) -> list[dict]:
    """Read existing chapter JSON pages and deterministically refresh page numbers and quality tags."""
    ch_path = CHAPTERS_DIR / f"{chapter_num:02d}.json"
    existing = json.loads(ch_path.read_text(encoding="utf-8"))
    pages = []
    for p in existing.get("pages", []):
        vol = int(p["volume"])
        leaf = int(p["leaf"])
        text = p["text"]
        # Verified directly on Dar al-Taqwa (2019) scans: printed_page = leaf + 1 in both volumes.
        printed_page = leaf + 1
        page_type, ocr_status = classify_ocr_page(text)
        pages.append({
            "volume": vol,
            "page": printed_page,
            "leaf": leaf,
            "page_type": page_type,
            "ocr_status": ocr_status,
            "text": text,
        })
    return pages


def build_pages_from_archive(ch: dict, vol_data: dict) -> list[dict]:
    pages = []
    for vol, start_leaf, end_leaf in ch["ranges"]:
        idx, txt = vol_data[vol]
        for leaf in range(start_leaf, min(end_leaf + 1, len(idx))):
            s_off, e_off = idx[leaf][0], idx[leaf][1]
            raw_page = txt[s_off:e_off]
            cleaned = clean_ocr_page(raw_page)
            if not cleaned:
                continue
            printed_page = leaf + 1
            page_type, ocr_status = classify_ocr_page(cleaned)
            pages.append({
                "volume": vol,
                "page": printed_page,
                "leaf": leaf,
                "page_type": page_type,
                "ocr_status": ocr_status,
                "text": cleaned,
            })
    return pages


def main():
    parser = argparse.ArgumentParser(description="Build or enrich Najm al-Muhtadi datasets.")
    parser.add_argument(
        "--from-existing",
        action="store_true",
        help="Refresh page numbers, quality flags, and metadata from existing data/chapters/*.json without re-downloading hOCR.",
    )
    args = parser.parse_args()

    vol_data = None
    if not args.from_existing:
        src_dir = find_source_dir()
        print(f"Using Archive.org digitized source from: {src_dir}")
        vol_data = {
            1: load_volume_pages(src_dir, 1),
            2: load_volume_pages(src_dir, 2),
        }
    else:
        print("Refreshing metadata, verified page numbering, and OCR quality tags from existing chapter files...")

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    CHAPTERS_DIR.mkdir(parents=True, exist_ok=True)

    chapter_summaries = []
    search_index = []
    total_pages = 0
    total_text_pages = 0
    total_divider_pages = 0
    total_chars = 0

    for ch in CHAPTER_DEFS:
        num = ch["number"]
        if args.from_existing:
            pages = build_pages_from_existing(num)
        else:
            pages = build_pages_from_archive(ch, vol_data)

        vols_present = []
        for p in pages:
            if p["volume"] not in vols_present:
                vols_present.append(p["volume"])
            total_chars += len(p["text"])
            if p["page_type"] == "title_or_divider":
                total_divider_pages += 1
            else:
                total_text_pages += 1

        total_pages += len(pages)
        chapter_file = f"{num:02d}.json"
        first_p = pages[0] if pages else {"volume": 1, "page": 1}
        last_p = pages[-1] if pages else {"volume": 1, "page": 1}

        # Build per-volume page spans for fast global Vol+Page jump resolution
        vol_spans = []
        for v in vols_present:
            v_pages = [p["page"] for p in pages if p["volume"] == v]
            if v_pages:
                vol_spans.append({
                    "volume": v,
                    "start_page": min(v_pages),
                    "end_page": max(v_pages),
                })

        chapter_payload = {
            "collection": "najm-al-muhtadi",
            "chapter_number": num,
            "slug": ch["slug"],
            "title_ar": ch["title_ar"],
            "title_ms": ch["title_ms"],
            "title_en": ch["title_en"],
            "summary_ms": ch["summary_ms"],
            "summary_en": ch["summary_en"],
            "themes": ch["themes"],
            "volumes": vols_present,
            "volume_page_spans": vol_spans,
            "page_range": {
                "start_volume": first_p["volume"],
                "start_page": first_p["page"],
                "end_volume": last_p["volume"],
                "end_page": last_p["page"],
            },
            "total_pages": len(pages),
            "ocr_notice": "Raw unproofread hOCR extracted from Internet Archive (njmmuhtdi — Dar al-Taqwa, 2019). Verify citations against the linked original page scan.",
            "text_source": "Archive.org Digitized Edition (njmmuhtdi — Dar al-Taqwa, 2019, 2 Vols., Raw Unproofread hOCR)",
            "pages": pages,
        }

        out_path = CHAPTERS_DIR / chapter_file
        with open(out_path, "w", encoding="utf-8", newline="\n") as f:
            json.dump(chapter_payload, f, ensure_ascii=False, indent=2)

        chapter_meta = {
            "number": num,
            "slug": ch["slug"],
            "file": f"./data/chapters/{chapter_file}",
            "title_ar": ch["title_ar"],
            "title_ms": ch["title_ms"],
            "title_en": ch["title_en"],
            "summary_ms": ch["summary_ms"],
            "summary_en": ch["summary_en"],
            "themes": ch["themes"],
            "volumes": vols_present,
            "volume_page_spans": vol_spans,
            "page_range": chapter_payload["page_range"],
            "total_pages": len(pages),
        }
        chapter_summaries.append(chapter_meta)

        # Lightweight preview using clean readable pages (skipping title/divider noise pages)
        readable_pages = [p for p in pages if p["page_type"] == "text"]
        preview_ar = " ".join(p["text"][:220] for p in readable_pages[:2])[:420]
        search_index.append({
            "chapter": num,
            "slug": ch["slug"],
            "title_ar": ch["title_ar"],
            "title_ms": ch["title_ms"],
            "title_en": ch["title_en"],
            "themes": ch["themes"],
            "volumes": vols_present,
            "volume_page_spans": vol_spans,
            "total_pages": len(pages),
            "preview_ar": preview_ar,
        })

        print(f"  [OK] {chapter_file}: {len(pages):3d} pages (V{first_p['volume']} p.{first_p['page']} - V{last_p['volume']} p.{last_p['page']})")

    # Attach scan URLs to featured passages
    enriched_featured = []
    for fp in FEATURED_PASSAGES:
        item = dict(fp)
        item["scan_image_url"] = make_scan_image_url(fp["volume"], fp["leaf"], 1000)
        item["bookreader_url"] = make_bookreader_url(fp["volume"], fp["leaf"])
        enriched_featured.append(item)

    collection_payload = {
        "collection": "najm-al-muhtadi",
        "title": "Maktabah Maftoohah — Najm al-Muhtadi wa Rajm al-Mu'tadi",
        "title_short": "Najm al-Muhtadi wa Rajm al-Mu'tadi",
        "title_ar": "نجم المهتدي ورجم المعتدي",
        "author": {
            "name_ar": "الإمام الفقيه القاضي المتكلم فخر الدين أبو عبد الله محمد بن محمد بن عثمان بن عمر ابن المعلم القرشي الدمشقي الشافعي",
            "name_ms": "Al-Imam Fakhruddin Abu 'Abdillah Muhammad bin Muhammad Ibn al-Mu'allim al-Qurasyi al-Dimasyqi al-Syafi'i",
            "name_en": "Imam Fakhruddin Abu 'Abdillah Muhammad ibn Muhammad Ibn al-Mu'allim al-Qurashi al-Dimashqi al-Shafi'i",
            "dates": "660–725 H (1262–1325 M)",
            "madhhab": "Syafi'i / Asy'ari (Ahlus Sunnah wal Jama'ah)"
        },
        "provenance": {
            "primary_edition": "Dar al-Taqwa, Damascus (1st Ed., 1440 AH / 2019 CE, 2 Volumes, ed. Bilal Muhammad Hatim al-Saqqa)",
            "manuscripts": [
                "Author's Autograph Manuscript (نسخة بخط المؤلف)",
                "Bibliothèque nationale de France (BnF), Paris — MS Arabe 638"
            ],
            "digital_source": "Internet Archive (identifier: njmmuhtdi — nmrm1 & nmrm2)",
            "archive_item": ARCHIVE_ITEM,
            "scan_iiif_template": "https://iiif.archive.org/image/iiif/2/njmmuhtdi%2Fnmrm{vol}_jp2.zip%2Fnmrm{vol}_jp2%2Fnmrm{vol}_{leaf4}.jp2/full/{width},/0/default.jpg",
            "bookreader_template": "https://archive.org/details/njmmuhtdi/nmrm{vol}/page/n{leaf}/mode/1up",
            "text_integrity_note_ms": "AMARAN OCR & INTEGRITI TEKS: Teks halaman penuh 2 jilid (1,092 halaman) adalah hasil ekstraksi OCR mentah (hOCR) yang BELUM disemak pruf daripada arkib digital Internet Archive (njmmuhtdi — cetakan Dar al-Taqwa 2019) dan mengandungi ralat pengecaman aksara. Sila rujuk imbasan halaman asal melalui butang 'Lihat Imbasan' untuk mengesahkan setiap petikan. Petikan Terpilih (5 teks Arab) telah disemak terus pada imbasan cetakan asal, manakala terjemahan Bahasa Melayu dan Inggerisnya adalah terjemahan berbantu AI yang menunggu semakan sarjana.",
            "text_integrity_note_en": "OCR & TEXT INTEGRITY NOTICE: Full-page text across the 2 volumes (1,092 pages) is raw, unproofread hOCR extracted from Internet Archive (njmmuhtdi — Dar al-Taqwa 2019 print edition) and contains character recognition errors. Always verify citations against the original scanned page via the 'View Scan' button. The 5 Featured Arabic excerpts have been directly transcribed and verified against the printed scans, while their Malay and English translations are AI-assisted and pending scholarly review.",
            "text_integrity_note_ar": "تنبيه أمانة النص والتعرف الضوئي (OCR): النص الكامل للصفحات (١٠٩٢ صفحة) مستخرج آلياً من طبقة التعرف الضوئي الخام (hOCR) غير المصحَّحة من أرشيف الإنترنت (njmmuhtdi — طبعة دار التقوى ٢٠١٩) وقد يحتوي على أخطاء قراءة آلية. يُرجى مراجعة صورة الصفحة الأصلية عبر زر «عرض المصورة» للتحقق من كل نقل. أما المختارات الخمسة فقد قوبل نصها العربي مباشرةً بصور الطبعة المطبوعة، بينما ترجماتها الملايوية والإنجليزية بمساعدة الذكاء الاصطناعي وبانتظار المراجعة العلمية."
        },
        "metrics": {
            "total_volumes": 2,
            "total_chapters": len(chapter_summaries),
            "total_abwab": 16,
            "has_muqaddimah": True,
            "total_digitized_pages": total_pages,
            "readable_ocr_pages": total_text_pages,
            "divider_or_unreadable_pages": total_divider_pages,
            "total_arabic_chars": total_chars,
            "domain": "Akidah, Ilmu Kalam, Tabaqat Ulama & Fatwa Tanzih",
            "historical_era": "Kurun ke-7 & ke-8 Hijrah (Era Mamluk, Damsyik)"
        },
        "volumes": [
            {
                "volume": 1,
                "title_ar": "الجزء الأول: المقدمة، التأويل نقلاً وعقلاً، وطبقات أهل السنة (الأبواب ١–٩)",
                "title_ms": "Jilid 1: Mukadimah, Dalil Takwil Naqli & Aqli, dan Tabaqat Ulama (Bab 1–9)",
                "title_en": "Volume 1: Introduction, Scriptural & Rational Ta'wil, and Scholarly Generations (Ch. 1–9)",
                "pages_range": "53–620",
                "chapters": [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
                "summary_ms": "Merangkumi Khutbah Kitab, dalil naqli dan aqli bagi takwil dan tanzih, athar para Sahabat dan Tabi'in, kalam tokoh tasawuf Sunni, biografi dan pujian terhadap Imam Abu al-Hasan al-Asy'ari, serta tabaqat para ulama Ahlus Sunnah.",
                "summary_en": "Covers the Opening Address, scriptural and rational proofs for ta'wil and tanzih, reports of the Companions and Tabi'in, Sunni ascetics, biography of Imam al-Ash'ari, and major scholarly generations."
            },
            {
                "volume": 2,
                "title_ar": "الجزء الثاني: تتمة الطبقات، نقد المناكير، الكلام النفسي، التأويل والفتاوى (الأبواب ٩–١٦)",
                "title_ms": "Jilid 2: Sambungan Tabaqat, Kritikan Hadith, Kalamullah, Takwil & Fatwa (Bab 9–16)",
                "title_en": "Volume 2: Contemporary Scholars, Hadith Criticism, Divine Speech, Ta'wil & Fatawa (Ch. 9–16)",
                "pages_range": "6–542",
                "chapters": [9, 10, 11, 12, 13, 14, 15, 16],
                "summary_ms": "Merangkumi sambungan biografi ulama muktabar dan sezaman pengarang (Ibn Daqiq al-'Id, al-Qarafi, Ibn Jama'ah), kritikan sanad riwayat mungkar, jawapan mendalam mengenai Kalamullah al-Nafsi, takwil mutasyabihat, himpunan fatwa ulama (termasuk nas Imam al-Syafi'i di Jil. 2 hlm. 430 / rujukan popular hal. 551), serta enam fasal sejarah penutup.",
                "summary_en": "Covers contemporary 7th–8th century AH authorities, hadith narrator criticism, systematic answers on eternal Divine Speech, interpretation of mutashabihat, juristic verdicts (including Imam al-Shafi'i via Qadi al-Husayn on Vol. 2 p. 430 / widely cited as p. 551), and six historical concluding sections."
            }
        ],
        "featured_passages": enriched_featured,
        "chapters": chapter_summaries,
    }

    with open(DATA_DIR / "collection.json", "w", encoding="utf-8", newline="\n") as f:
        json.dump(collection_payload, f, ensure_ascii=False, indent=2)

    with open(DATA_DIR / "search-index.json", "w", encoding="utf-8", newline="\n") as f:
        json.dump({"collection": "najm-al-muhtadi", "chapters": search_index}, f, ensure_ascii=False, indent=2)

    print(
        f"\n[DONE] Built najm-al-muhtadi dataset: {len(chapter_summaries)} chapters, "
        f"{total_pages} digitized pages ({total_text_pages} text, {total_divider_pages} title/divider), "
        f"{total_chars:,} chars."
    )


if __name__ == "__main__":
    main()
