---
marp: true
theme: default
size: 16:9
paginate: true
header: "Sistem Informasi Asesmen Kompetensi & Seleksi JPT"
footer: "Paparan Eksekutif Business Owner & Panduan Pengguna Sistem"
---

# Sistem Informasi Asesmen Kompetensi & Seleksi JPT
### Digitalisasi Assessment Center End-to-End: Pengelolaan Kegiatan, Penilaian Multi-Metode, Live Score JPM, hingga Pengesahan Dokumen Bertanda Tangan Digital

- **100% Real-Time:** Kalkulasi Skor Capaian, Total Skor, JPM, dan Rekomendasi otomatis.
- **Multi-Jabatan:** 1 Kegiatan menaungi banyak Target Jabatan dengan standar level & bobot mandiri.
- **Legal & Terverifikasi:** Dokumen PDF resmi dilengkapi Tanda Tangan Digital (P12/X.509) & QR Code Verifikasi Publik.

**Audiens:** Business Owner, Pimpinan / Panitia Seleksi, Admin Sekretariat, dan Tim Asesor.

---

## 01 • Latar Belakang: Mengapa Beralih dari Excel Manual ke Sistem Terintegrasi?

| Aspek | Pengelolaan Manual (File Excel) | Sistem Informasi Asesmen Kompetensi |
|---|---|---|
| **Input & Rumus** | Rawan salah rumus, tertimpa, atau salah ketik angka skor. | Asesor cukup menulis *Evidence* & memilih kriteria Skala Nilai; skor otomatis. |
| **Koordinasi File** | File Excel tersebar di banyak asesor; rekapitulasi digabung manual. | *Single Source of Truth* — seluruh input langsung teragregasi real-time. |
| **Monitoring** | Sulit memantau asesor mana yang belum mengisi per kompetensi. | Menu **Monitoring Input Asesor** memantau progres real-time (mis. `1/9 kompetensi`). |
| **Banyak Jabatan** | Harus menggandakan file Excel untuk tiap jabatan berbeda. | **Multi-Target Jabatan** dalam 1 kegiatan dengan bobot & level mandiri. |
| **Audit & Keamanan** | Tidak ada rekam jejak siapa yang mengubah nilai dan kapan. | **Audit Log** terpusat + penguncian bertahap + *Snapshot* permanen saat Final. |
| **Pengesahan** | Cetak fisik, tanda tangan basah, scan ulang, sulit diverifikasi publik. | **Tanda Tangan Digital PDF (P12)** + **QR Code Verifikasi Publik**. |

---

## 02 • Nilai Strategis bagi Business Owner & Pimpinan Instansi

1. **Efisiensi Waktu & Operasional (Kecepatan)**
   - Pangkas waktu rekapitulasi dari hitungan hari menjadi instan (*real-time*).
   - Import massal Peserta, Skor SJT, dan Plotting Asesor via Excel + algoritma **Set Otomatis Plotting Asesor**.
2. **Akurasi & Kepatuhan Regulasi ASN (Kualitas Data)**
   - Mendukung 9 Kompetensi Manajerial & Sosial Kultural (Permenpan RB No. 38/2017) + Kompetensi Teknis.
   - Validasi otomatis total bobot metode tepat **100% per kompetensi** sebelum finalisasi.
3. **Transparansi & Fleksibilitas Operasional (Tata Kelola)**
   - *Rekap Live Score* otomatis diurutkan dari skor **JPM tertinggi** lengkap dengan fitur *sorting* di semua kolom.
   - Admin masih dapat menambah peserta susulan saat kegiatan berlangsung & memindahkan plotting asesor yang berhalangan (nilai otomatis diwariskan).
4. **Keabsahan Hukum & Keamanan (Legalitas)**
   - Hasil akhir di-*snapshot* permanen saat status `Final`; PDF dilengkapi Tanda Tangan Digital & QR verifikasi `/verify/[kode]`.

---

## 03 • Ekosistem 4 Peran Pengguna (Role-Based Access Control)

- **Super Admin (Otoritas Tertinggi Sistem)**
  - Dibuat melalui bootstrap aman (`.env`), tidak dapat dihapus/dinonaktifkan, dan satu-satunya yang dapat membuat akun Admin baru.
- **Admin Sekretariat (Pengelola Operasional Asesmen)**
  - Mengelola Kegiatan & Target Jabatan, mengatur metode/bobot/indikator, import Excel, plotting asesor, memantau progres, melakukan *Admin Override*, dan mengajukan dokumen TTD.
- **Asesor Kompetensi (Penilai Simulasi & Wawancara)**
  - Mengakses penugasan pribadi (`Peserta × Metode`), mengisi narasi *Evidence* perilaku, memilih kriteria Skala Nilai, menyimpan *Draft* bertahap, dan melakukan *Submit*.
- **Pimpinan / Panitia Seleksi (Pengambil Keputusan & Penandatangan)**
  - Memantau *Dashboard* & *Rekap Live Score* (peringkat JPM & rekomendasi), melihat grafik radar peserta, mengunduh laporan, serta menandatangani dokumen resmi secara digital.

---

## 04 • Konsep Multi-Target Jabatan dalam Satu Kegiatan Asesmen

**Satu Kegiatan Asesmen (Batch)** bertindak sebagai wadah induk yang dapat memiliki **banyak Target Jabatan** sekaligus:

- **Target Jabatan A** *(mis. Kepala Dinas Kesehatan — Level Standar 4)*
  - Metode: SJT (10%), Analisa Kasus (30%), Wawancara (60%) | Status: `FINAL`
- **Target Jabatan B** *(mis. Widyabasa Ahli Madya — Level Standar 3)*
  - Metode: SJT (10%), LGD (30%), Wawancara (60%) | Status: `BERLANGSUNG`
- **Target Jabatan C** *(mis. Kepala Biro Hukum — Level Standar 4)*
  - Metode: SJT (5%), AK (25%), In-Tray (20%), Wawancara (50%) | Status: `PERSIAPAN`

> **Keunggulan:** Tiap Target Jabatan tidak saling menunggu untuk difinalkan, memiliki konfigurasi metode/bobot/skala nilai mandiri, dan menerbitkan dokumen resmi tersendiri.

---

## 05 • Siklus Hidup Asesmen (5 Tahap Status Target Jabatan)

1. **`DRAFT` (Perancangan):** Atur Level Standar, Metode & Bobot, Kompetensi Simulasi, Matriks Kompetensi per Metode, dan Skala Nilai Indikator.
2. **`PERSIAPAN` (Peserta & Plotting):** Tambah/Import Peserta dari Excel & Plotting Asesor (Manual, Import Excel, atau **Set Otomatis**).
3. **`BERLANGSUNG` (Pelaksanaan):** Pengaturan metode/bobot terkunci otomatis. Asesor mengisi penilaian, Admin input SJT. *(Admin masih dapat menambah peserta susulan & menggeser plotting asesor)*.
4. **`REVIEW` (Verifikasi):** Penilaian asesor & penambahan peserta baru dikunci. Admin memverifikasi kelengkapan 100% dan melakukan koreksi/buka kunci bila diperlukan.
5. **`FINAL` (Snapshot & Pengesahan):** Hasil di-*snapshot* permanen ke database, ekspor Excel/PDF dibuka, dan dokumen diajukan ke Pimpinan untuk Tanda Tangan Digital.

---

## 06 • Panduan User 1: Admin Sekretariat (Konfigurasi, Import & Plotting)

- **Konfigurasi Metode & Bobot Cerdas**
  - Matriks interaktif untuk mengatur kompetensi apa saja yang dinilai oleh tiap metode.
  - Pratinjau otomatis **Total Bobot per Kompetensi** (wajib 100% per kompetensi sebelum finalisasi).
- **3 Template Excel Terstandar (Urutan Kolom: `Nama Peserta` → `NIP`)**
  - **Import Peserta:** `Nama Peserta | NIP | Jabatan Saat Ini | Pangkat/Golongan | Unit Kerja | Email | No. HP`.
  - **Input Skor SJT:** `Nama Peserta | NIP | [Kode Kompetensi...]`.
  - **Plotting Asesor:** `No | Nama Peserta | NIP | [Metode Simulasi...]` (dilengkapi *dropdown* daftar asesor).
  - Seluruh fitur import dilengkapi **Tabel Pratinjau (Valid / Duplikat / Error)** sebelum disimpan.
- **Set Otomatis Penugasan Asesor**
  - Fitur distribusi otomatis (*Bagi Rata per Metode* / *Rotasi 1 Asesor per Metode*) yang memastikan 1 peserta dinilai oleh asesor berbeda di tiap metode.

---

## 07 • Panduan User 2: Asesor (Input Penilaian & Evidence)

1. **Buka Menu `Penilaian Saya` (`/penilaian`)**
   - Menampilkan daftar peserta dan metode simulasi yang ditugaskan lengkap dengan filter kegiatan & status.
2. **Isi Narasi Evidence & Pilih Kriteria Skala Nilai**
   - Untuk setiap kompetensi pada metode tersebut, asesor menuliskan **Evidence** (bukti perilaku yang teramati).
   - Asesor memilih satu opsi kriteria pada **Skala Nilai Indikator** — **skor angka langsung terisi otomatis** tanpa ketik manual.
3. **Simpan Draft Bertahap atau Submit Final**
   - Klik **Simpan Draft** kapan saja (bisa dicicil satu per satu kompetensi) dan progres langsung terlihat oleh Admin.
   - Klik **Submit** setelah seluruh kompetensi pada metode tersebut lengkap (otomatis terkunci).

---

## 08 • Panduan User 3: Admin Operasional (Monitoring, Pindah Plotting, & Override)

- **Monitoring Input Asesor (`/penilaian/monitoring`)**
  - Pantau progres pengisian per Asesor dan matriks `Peserta × Metode` secara *real-time*.
  - Begitu asesor menyimpan draft 1 kompetensi saja, indikator langsung menampilkan progres `1/9 kompetensi`.
- **Pewarisan Nilai Saat Pindah Plotting Asesor**
  - Jika Asesor A sudah menilai peserta namun berhalangan dan plotting dipindahkan oleh Admin ke Asesor B, **seluruh nilai & evidence otomatis diwariskan ke Asesor B** sehingga pekerjaan tidak hilang.
- **Admin Override & Buka Kunci**
  - Admin/Super Admin dapat membantu menginput atau merevisi penilaian atas nama asesor pada tahap `Berlangsung` maupun `Review`, serta membuka kunci penilaian yang sudah telanjur di-*submit*.

---

## 09 • Metodologi Skoring: Capaian Kompetensi, Total Skor, JPM & Rekomendasi

- **Capaian per Kompetensi** = $\sum (\text{Bobot Metode} \times \text{Skor Metode})$ *(total bobot metode pencakup = 100%)*.
- **Total Skor** = $\sum \text{Capaian Kompetensi Terpilih}$.
- **Total Standar** = $\sum \text{Level Standar Tiap Kompetensi Terpilih}$.
- **Job Person Match (JPM)** = $(\text{Total Skor} / \text{Total Standar}) \times 100\%$.

| Rentang JPM | Kategori Rekomendasi | Keterangan |
|---|---|---|
| **JPM ≥ 80%** | **Memenuhi Syarat (MS)** | Memenuhi standar kompetensi jabatan secara optimal. |
| **68% ≤ JPM < 80%** | **Masih Memenuhi Syarat (MMS)** | Memenuhi sebagian besar standar, perlu pengembangan di beberapa area. |
| **JPM < 68%** | **Kurang Memenuhi Syarat (KMS)** | Capaian kompetensi masih di bawah ambang batas minimal. |

---

## 10 • Panduan User 4: Pimpinan & Panitia Seleksi (Rekap Live Score & Analisis)

- **Tabel Rekap Live Score (`/rekap`)**
  - Dilengkapi kolom nomor urut (**`No.`**) dinamis.
  - Secara *default* otomatis mengurutkan peserta dari **Skor JPM Paling Tinggi**.
  - **Sorting Interaktif di Semua Kolom:** Klik judul kolom `Peserta`, masing-masing kompetensi (`INT`, `KS`, `KOM`, `OPH`, `PP`, `PDOL`, `MP`, `PK`, `PB`), `Total Skor`, `JPM`, `Rekomendasi`, atau `Kelengkapan` untuk mengurutkan *Ascending/Descending*.
- **Profil Individu & Grafik Radar**
  - Visualisasi perbandingan *Skor Capaian vs Level Standar* pada tiap kompetensi beserta rincian *Evidence* dari seluruh asesor.
- **Export Excel & PDF**
  - Unduh rekapitulasi lengkap dalam format `.xlsx` maupun `.pdf`.

---

## 11 • Pengesahan Dokumen Resmi & Tanda Tangan Digital (QR Verifikasi)

1. **Pengajuan oleh Admin:** Setelah Target Jabatan berstatus `FINAL`, Admin mengajukan dokumen Rekap Hasil / Berita Acara untuk ditandatangani.
2. **Review & Re-Autentikasi Pimpinan:** Pimpinan menerima notifikasi Email/WA, membuka menu **Tanda Tangan (`/tanda-tangan`)**, me-review PDF, dan memasukkan ulang password untuk konfirmasi.
3. **Penandatanganan Kriptografis:** Sistem menyematkan stempel visual, **QR Code unik**, **Tanda Tangan Digital (sertifikat P12/X.509)**, dan mencatat hash **SHA-256**.
4. **Verifikasi Publik (`/verify/[kode]`):** Siapa pun dapat memindai QR Code pada dokumen untuk memeriksa keaslian, nama penandatangan, waktu pengesahan, dan kecocokan hash dokumen secara langsung.

---

## 12 • Tata Kelola, Keamanan, Notifikasi & Kustomisasi Tema UI

- **Audit Log Terpusat dengan Paging & Filter (`/audit`)**
  - Dilengkapi *server-side pagination* (25/50/100 baris per halaman) serta filter pencarian bebas, Entitas, Jenis Aksi, dan Pengguna.
- **Keamanan Berlapis (*Defense in Depth*)**
  - Token **PASETO v4**, *password hashing* **Argon2id**, rate-limiting, penyimpanan objek privat di **MinIO** dengan *Presigned URL*, dan proteksi rute RBAC.
- **Microservice Notifikasi Email (SMTP) & WhatsApp**
  - Mendukung WhatsApp Business Cloud API resmi (*Official*) maupun mode scan QR (*wwebjs*).
- **8 Katalog Tema UI Instansi (`/pengaturan/tema`)**
  - *Government Clean, Kuning Formal, Minimal SaaS, Industrial Steel, Swiss Grid, Carbon Engineering, Neo-Brutalist,* dan *Soft Neumorphic* (mendukung *Light & Dark Mode*).

---

## 13 • Kesimpulan & Kesiapan Implementasi Produksi

- **Bagi Business Owner & Pimpinan:** Keputusan berbasis data *real-time*, transparan, teraudit, dan menghasilkan dokumen resmi yang sah secara kriptografis.
- **Bagi Admin Sekretariat:** Konfigurasi multi-jabatan fleksibel, import Excel cepat (`Nama Peserta` → `NIP`), plotting otomatis, dan kendali operasional penuh.
- **Bagi Tim Asesor:** Fokus mengamati perilaku & menulis *Evidence* tanpa risiko salah hitung rumus.
- **Kesiapan Infrastruktur:** Dilengkapi *Installer Otomatis* (`install.sh` + Docker Compose), fitur *Backup & Restore* terpadu, serta dokumentasi lengkap (*SRS, User Guide, Dev Guide, & UAT*).

### Terima Kasih — Sesi Diskusi & Demo Aplikasi
