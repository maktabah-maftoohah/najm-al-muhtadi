# Maktabah Maftoohah — Najm al-Muhtadi wa Rajm al-Mu'tadi (نجم المهتدي ورجم المعتدي)

> Sebahagian daripada ekosistem **Maktabah Maftoohah (المكتبة المفتوحة)** — Perpustakaan Digital Warisan Islam Terbuka & Sifar-Bina.

## Mengenai Kitab

* **Judul Kitab**: *Najm al-Muhtadi wa Rajm al-Mu'tadi* (*نجم المهتدي ورجم المعتدي*)
* **Pengarang**: Al-Imam al-Faqih al-Qadi al-Mutakallim **Fakhruddin Abu 'Abdillah Muhammad bin Muhammad bin 'Uthman bin 'Umar Ibn al-Mu'allim al-Qurasyi al-Dimasyqi al-Syafi'i** (660–725 H / 1262–1325 M)
* **Bidang**: Akidah, Ilmu Kalam, Kaedah Takwil & Tanzih, Tabaqat Ulama Ahlus Sunnah wal Jama'ah, Kritikan Riwayat Mungkar, dan Himpunan Fatwa
* **Skop Digital**: **2 Jilid Lengkap** · **Mukadimah + 16 Bab** · **1,092 Halaman Digital**
* **Rujukan Utama Nusantara**: Termasuk rujukan terkenal **Bab 15 — Jil. 2 Hlm. 429** (dirujuk secara meluas melalui penomboran manuskrip Paris / klasik sebagai **hal. 551**) yang menukilkan *Kifayat al-Nabih* (Ibn al-Rif'ah) dan *Rawdat al-Talibin* (Imam al-Nawawi) daripada Qadi al-Husayn tentang nas Imam al-Syafi'i.

## Sumber Primer & Integriti Teks

* **Edisi Cetak Primer**: Dar al-Taqwa, Damsyik (Cetakan Pertama, 1440 H / 2019 M, 2 Jilid, tahqiq Bilal Muhammad Hatim al-Saqqa).
* **Manuskrip Asal**: Naskhah tulisan tangan pengarang (*autograph*) dan manuskrip Bibliothèque nationale de France (BnF), Paris — MS Arabe 638.
* **Arkib Digital**: Internet Archive (`njmmuhtdi`).
* **Polisi Integriti**: Teks penuh 2 jilid diekstrak secara deterministik daripada edisi cetak digital tanpa sebarang penjanaan atau tokok tambah teks oleh AI.

## Ciri-ciri Pembaca Digital

* **Sifar-Bina (*Zero-Build Vanilla ES6*)**: Berjalan terus pada pelayar moden tanpa kompilasi atau pergantungan luaran.
* **Luar Talian (*Offline-First PWA*)**: Service Worker (`sw.js`) menyimpan teras aplikasi dan fail bab JSON secara dinamik.
* **Carian Penuh Kitab (Tanpa Baris)**: Carian normalisasi teks Arab merentasi keseluruhan 17 fail bab (1,092 halaman).
* **Dwi-Bahasa & Arab (`MS / EN / AR`)**: Antara muka Bahasa Melayu (lalai), Inggeris, dan Arab dengan kawalan saiz fon Arab dan mod gelap/terang.
* **Indeksasi SEO Universal**: Halaman statik pra-render bagi setiap bab (`bab/0/`–`bab/16/`) dan rujukan terkenal (`hal-551/`), lengkap dengan JSON-LD Schema.org, `sitemap.xml`, `robots.txt`, dan `llms.txt`.

## Pembangunan & Pengesahan

```bash
python scripts/serve.py --port 8000
python scripts/verify_project.py
python scripts/verify_data_integrity.py
```
