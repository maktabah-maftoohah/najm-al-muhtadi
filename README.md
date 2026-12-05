# Maktabah Maftoohah — Najm al-Muhtadi wa Rajm al-Mu'tadi (نجم المهتدي ورجم المعتدي)

> Sebahagian daripada ekosistem **Maktabah Maftoohah (المكتبة المفتوحة)** — Perpustakaan Digital Warisan Islam Terbuka & Sifar-Bina.

## Mengenai Kitab

* **Judul Kitab**: *Najm al-Muhtadi wa Rajm al-Mu'tadi* (*نجم المهتدي ورجم المعتدي*)
* **Pengarang**: Al-Imam al-Faqih al-Qadi al-Mutakallim **Fakhruddin Abu 'Abdillah Muhammad bin Muhammad bin 'Uthman bin 'Umar Ibn al-Mu'allim al-Qurasyi al-Dimasyqi al-Syafi'i** (660–725 H / 1262–1325 M)
* **Bidang**: Akidah, Ilmu Kalam, Kaedah Takwil & Tanzih, Tabaqat Ulama Ahlus Sunnah wal Jama'ah, Kritikan Riwayat Mungkar, dan Himpunan Fatwa
* **Skop Digital**: **2 Jilid Lengkap** · **Mukadimah + 16 Bab** · **1,092 Halaman Digital** (Jilid 1: hlm. 53–620; Jilid 2: hlm. 6–542)
* **Rujukan Utama Nusantara**: Termasuk rujukan terkenal **Bab 15 — Cetakan Dar al-Taqwa (2019), Jil. 2 Hlm. 430** (daun imbasan 429; dirujuk secara meluas dalam penulisan sekunder Nusantara sebagai **hal. 551**) yang menukilkan *Kifayat al-Nabih* (Ibn al-Rif'ah, 4/24) dan *Rawdat al-Talibin* (Imam al-Nawawi, 11/240) daripada Qadi al-Husayn tentang nas Imam al-Syafi'i.

## Sumber Primer, Integriti Teks & Pendedahan Ketelusan

* **Edisi Cetak Primer**: Dar al-Taqwa, Damsyik (Cetakan Pertama, 1440 H / 2019 M, 2 Jilid, tahqiq Bilal Muhammad Hatim al-Saqqa).
* **Manuskrip Asal**: Naskhah tulisan tangan pengarang (*autograph*) dan manuskrip Bibliothèque nationale de France (BnF), Paris — MS Arabe 638.
* **Arkib Digital**: Internet Archive (`njmmuhtdi` — `nmrm1` & `nmrm2`).
* **Status OCR Halaman Penuh**: Teks penuh 1,092 halaman diekstrak daripada lapisan **OCR mentah (hOCR) yang belum disemak pruf** dan mengandungi ralat pengecaman aksara. Setiap halaman disertakan butang **Lihat Imbasan** untuk memaparkan imbasan cetak asal terus daripada Archive.org (IIIF / BookReader) bagi pengesahan ilmiah. Halaman pemisah/judul bab berhias ditandakan secara automatik (`title_or_divider`) supaya ralat OCR mentah tidak mengelirukan pembaca.
* **Petikan Terpilih & Terjemahan**: Kesemua 5 teks Arab dalam *Petikan Terpilih* telah disemak terus pada imbasan cetakan Dar al-Taqwa (2019). Terjemahan **Bahasa Melayu** dan **Bahasa Inggeris** dilabel secara telus sebagai **terjemahan berbantu AI yang menunggu semakan sarjana**.

## Ciri-ciri Pembaca Digital

* **Pemapar Imbasan Halaman Asal (*Scan Viewer*)**: Paparan imbasan resolusi tinggi pada setiap halaman dengan kawalan zum, navigasi halaman, pautan terus ke Archive.org BookReader, dan mod perbandingan bersebelahan dengan OCR.
* **Sifar-Bina (*Zero-Build Vanilla ES6*)**: Berjalan terus pada pelayar moden tanpa kompilasi atau pergantungan luaran.
* **Luar Talian (*Offline-First PWA*)**: Service Worker (`sw.js`) menggunakan strategi *stale-while-revalidate* agar kemas kini data sampai kepada pengguna.
* **Carian Penuh Kitab (Tanpa Baris)**: Carian selari merentasi kesemua 17 fail bab dengan petikan konteks tepat dan sorotan teks Arab berbaris.
* **Dwi-Bahasa Penuh (`MS / EN / AR`)**: Antara muka penuh Bahasa Melayu, Inggeris, dan Arab (`dir="rtl"`), serta pilihan paparan terjemahan Melayu, Inggeris, atau dwi-bahasa serentak.

## Pembangunan, F5 (Antigravity IDE) & Pengesahan

* **Jalankan dengan F5**: Buka repositori ini (atau `maktabah-orchestrator`) di Antigravity IDE dan tekan **F5** untuk menjalankan pelayan tempatan (`scripts/serve.py`) serta membuka pelayar secara automatik.

```bash
python scripts/serve.py --port 8000
python scripts/verify_project.py
python scripts/verify_data_integrity.py
node --test tests/search-utils.test.mjs
```
