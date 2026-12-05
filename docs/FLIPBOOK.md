# Flipbook Bukti Digital (`flipbook.html`) — Dokumentasi Teknikal

Pemapar flipbook dua halaman (**Right-to-Left / RTL**) bagi kitab *Najm al-Muhtadi wa Rajm al-Mu'tadi* dibina secara **Sifar-Bina (Vanilla ES6)** dan berhos kendiri sepenuhnya tanpa kebergantungan kepada pelayan imej luaran.

---

## 1. Struktur Fail

- [`flipbook.html`](../flipbook.html) — Antara muka flipbook kendiri (bar alat, pentas dua halaman RTL, pelaras halaman, dan panel teks/terjemahan).
- [`css/flipbook.css`](../css/flipbook.css) — Penggayaan tema gelap/terang, animasi pusingan 3D (`rotateY`), bingkai sasaran (`.is-target`), dan paparan responsif mudah alih.
- [`js/flipbook.js`](../js/flipbook.js) — Logik penghuraian URL, penyusunan pasangan halaman RTL, pramuatan imej bersebelahan, zum, kawalan papan kekunci/sentuhan, dan laci bukti.
- [`js/search-utils.js`](../js/search-utils.js) — Fungsi `scanUrls(volume, leaf)` dan `findChapterForPage(chapters, volume, page)`.
- [`data/flipbook-manifest.json`](../data/flipbook-manifest.json) — Manifes bilangan daun (`640` untuk Jilid 1, `672` untuk Jilid 2), konfigurasi WebP, dan senarai `editions` (menyokong penukaran edisi cetak/manuskrip apabila lebih daripada satu edisi tersedia).
- `pages/v1/0000.webp`–`0639.webp` & `pages/v2/0000.webp`–`0671.webp` — 1,312 imej halaman WebP mampat (`880px`, ~81.4 MB keseluruhan).
- [`scripts/convert_pdfs_to_webp.py`](../scripts/convert_pdfs_to_webp.py) — Skrip penjanaan imej WebP daripada PDF tempatan (`pdf/nmrm1.pdf`, `pdf/nmrm2.pdf`).

---

## 2. Pautan Terus ke Rujukan Tepat (Deep-Linking)

Gunakan parameter URL berikut untuk membuka flipbook tepat pada halaman bukti yang dikehendaki:

| Contoh URL | Sasaran |
|---|---|
| `flipbook.html?vol=2&page=430` | Membuka Jilid 2, Halaman 430 (Rujukan Hal. 551 — Nas Imam al-Syafi'i melalui Qadi al-Husayn) dan menandakan halaman tersebut dengan `★ Rujukan Sasaran`. |
| `flipbook.html?vol=1&page=53` | Membuka Jilid 1, Halaman 53 (Khutbah al-Kitab). |
| `flipbook.html?vol=2&leaf=429&lang=en` | Membuka daun imbasan `#429` dalam antara muka Bahasa Inggeris. |

Setiap kali halaman dibalikkan, URL dikemas kini secara automatik (`history.replaceState`) supaya butang **🔗 Salin Pautan Bukti** sentiasa menyalin pautan tepat bagi halaman yang sedang dipaparkan.

---

## 3. Kawalan & Pintasan

- **Anak panah kiri (`ArrowLeft`) / butang `‹`**: Halaman seterusnya (arah bacaan Arab RTL).
- **Anak panah kanan (`ArrowRight`) / butang `›`**: Halaman sebelumnya.
- **`Home` / `End`**: Kulit hadapan / halaman terakhir jilid semasa.
- **Sentuhan (Mudah Alih)**: Leret ke kanan untuk halaman seterusnya, leret ke kiri untuk halaman sebelumnya.
- **Mod 1 / 2 Halaman**: Bertukar secara automatik ke 1 halaman pada skrin `< 820px`, atau boleh ditukar secara manual melalui butang `📖 2 Hlm`.
- **Panel Teks & Terjemahan (`📜`)**: Memaparkan teks Arab berbaris serta terjemahan Bahasa Melayu dan Inggeris apabila berada pada halaman *Petikan Terpilih*, atau teks halaman bab yang sepadan.

---

## 4. Penjanaan Semula Imej WebP

Sekiranya PDF sumber dikemas kini dalam `pdf/` (diabaikan oleh Git melalui `.gitignore`), jalankan:

```bash
python scripts/convert_pdfs_to_webp.py --width 880 --quality 72 --force
python scripts/verify_project.py
python scripts/verify_data_integrity.py
```

---

> Untuk panduan menyalin seni bina flipbook ini ke repositori saudara yang lain dalam ekosistem Maktabah Maftoohah, rujuk `maktabah-orchestrator/docs/FLIPBOOK_ARCHITECTURE.md`.
