# Konsep Aplikasi Seleksi JPT — Assessment Center

> Catatan: konsep ini semula disusun dari data seleksi JPT Unsoed, tapi aplikasinya dirancang generik —
> tidak terikat ke satu instansi. Nama instansi hanya muncul sebagai contoh, bisa dikonfigurasi bebas.

Digitalisasi proses rekap penilaian seleksi Jabatan Pimpinan Tinggi (JPT) yang saat ini dikelola lewat Excel `REKAP PENILAIAN SELEKSI JPT UNSOED FINAL.xlsx`.

**Stack:** Next.js (App Router, fullstack) · Prisma (ORM) · PostgreSQL (data utama) · Redis (cache, session, job queue) · MinIO (object storage file) · Express.js (microservice notifikasi SMTP + WhatsApp) · PASETO (security token) · Nginx (reverse proxy) · shadcn/ui + Tailwind (UI, multi-tema).

---

## 1. Pemahaman Domain (hasil analisis Excel)

### 1.1 Objek utama

| Objek | Sumber di Excel | Keterangan |
|---|---|---|
| **Kegiatan Asesmen** (batch) | Sheet *data Batch Peserta* | Judul, tujuan, metode asesmen (label bebas), tanggal. **Wadah** bagi satu atau lebih Target Jabatan — kegiatan sendiri tidak lagi punya satu jabatan target tunggal (lihat perubahan v2 di bawah). |
| **Target Jabatan** *(baru, v2)* | — (dulu kolom `jabatan_target` di batch) | Satu kegiatan bisa punya **lebih dari satu** target jabatan (mis. "Kepala Dinas A" & "Kepala Dinas B" dalam satu batch seleksi). Tiap Target Jabatan punya level standar, metode & bobot, kompetensi yang dipakai, peserta, plotting, penilaian, dan rekap **sendiri-sendiri** — lihat bab 1.6. |
| **Peserta / Asesi** | Sheet *import data peserta* | Nama, NIP, jabatan saat ini, pangkat/golongan, pendidikan terakhir, jenis kelamin, unit kerja, unit organisasi induk **(field identitas tambahan v2)**. Peserta melamar ke **satu Target Jabatan** tertentu dalam kegiatan (jabatan target & level kompetensi ikut Target Jabatan yang dilamar, tidak lagi diinput ulang per peserta). Bisa didaftarkan satu-satu maupun **import massal Excel** dgn pratinjau + deteksi duplikat sebelum disimpan (lihat bab 4.2). |
| **Asesor** | Sheet *Import Asessor* | Nama, email, password |
| **Penilaian** | Sheet *Lembar Penilaian JPT* | Per peserta × per metode × per kompetensi: **Evidence** (narasi), **Indikator** (mis. `4.1 / 4.2`), **Skor** (mis. 3.25) |

### 1.2 Sembilan kompetensi manajerial & sosial kultural (katalog master)

> **Perubahan v2:** daftar di bawah adalah **katalog master** (data acuan, dikelola di `/master`) — bukan berarti setiap Target Jabatan otomatis memakai kesembilannya. Tiap Target Jabatan memilih sendiri kompetensi mana dari katalog ini yang dipakai dalam simulasinya (bisa 9, bisa kurang) — lihat bab 1.6.
>
> **Perubahan lanjutan:** admin bisa **menambah** kompetensi baru ke katalog ini dari `/master` (jadi tidak selalu persis 9). Kompetensi juga bisa **dinonaktifkan** (bukan dihapus permanen) — nonaktif berarti tidak lagi ditawarkan sbg pilihan baru di Kompetensi Simulasi Target Jabatan baru, tapi Target Jabatan yang sudah memakainya beserta seluruh data penilaian/hasil terkait tetap utuh (`kompetensi.aktif`, lihat 3.1).
>
> **Kategori kompetensi:** tiap kompetensi punya `kompetensi.kategori` — salah satu dari tiga kelompok baku ASN (Permenpan No. 38/2017): **Manajerial**, **Sosial Kultural**, **Teknis**. Kesembilan kompetensi bawaan di atas sudah dipetakan (8 Manajerial + 1 Sosial Kultural/Perekat Bangsa); kategori Teknis sengaja kosong di awal karena isinya spesifik per instansi/jabatan — admin menambahkannya sendiri lewat `/master` kalau perlu. Dipakai mengelompokkan tabel **Bobot Penilaian** (lihat 1.3 & 1.6).

1. Integritas
2. Kerja Sama
3. Komunikasi
4. Orientasi pada Hasil
5. Pelayanan Publik
6. Pengembangan Diri dan Orang Lain
7. Mengelola Perubahan
8. Pengambilan Keputusan
9. Perekat Bangsa

### 1.3 Metode penilaian, cakupan kompetensi, dan bobot

Tabel di bawah adalah **contoh/default** dari data Excel sumber — bukan aturan tetap. Sejak v2, tiap **Target Jabatan** bebas menyusun sendiri metode apa saja yang dipakai dan berapa bobotnya (lihat bab 1.6); nilai di bawah cukup jadi nilai awal saat Target Jabatan baru dibuat.

| Metode | Kompetensi yang dinilai (contoh) | Bobot (contoh) | Penginput |
|---|---|---|---|
| **SJT** (Situational Judgement Test) | Semua kompetensi terpilih | **5%** | Admin (hasil tes eksternal) |
| **Simulasi Analisa Kasus** | Integritas, Pelayanan Publik, Pengembangan Diri, Mengelola Perubahan, Perekat Bangsa (5) | **25%** | Asesor |
| **Simulasi LGD** | Kerja Sama, Komunikasi, Orientasi pada Hasil, Pengambilan Keputusan (4) | **25%** | Asesor |
| **Simulasi In-Tray** | Semua kompetensi terpilih | **20%** | Asesor |
| **Wawancara Kompetensi** | Semua kompetensi terpilih | **50%** | Asesor |

> Analisa Kasus (5 kompetensi) dan LGD (4 kompetensi) saling melengkapi menjadi 9 — keduanya menempati slot bobot 25% yang sama (pola ini valid kalau Target Jabatan memakai 9 kompetensi; kalau kompetensi yang dipilih lebih sedikit, admin menyesuaikan pembagian keduanya). Setiap metode per peserta ditangani **satu asesor** (kolom "Asesor" di tiap blok simulasi).
>
> **Aturan bobot (v3):** total bobot dijumlah **PER KOMPETENSI**, bukan flat rata semua metode — karena satu kompetensi lazimnya tidak dicakup semua metode sekaligus (mis. Analisa Kasus & LGD saling menggantikan, lihat cakupan di atas). Jadi total bobot SELURUH metode aktif di satu Target Jabatan boleh melebihi 100% (mis. SJT 15% + AK 25% + LGD 25% + Wawancara 60% = 125% total metode), asalkan utk **tiap kompetensi**, jumlah bobot metode yang benar-benar mencakupinya (lihat Kompetensi per Metode, 1.6) pas 100% (mis. kompetensi yang dicakup SJT+AK+Wawancara = 15+25+60 = 100%). Dihitung lewat `totalBobotPerKompetensi` (features/skoring/hitung.ts), ditampilkan sbg pratinjau read-only di card **Bobot Penilaian** (1.6), dan diblokir saat finalisasi kalau ada kompetensi yang belum pas 100% — TIDAK diblokir saat auto-save (admin boleh menyusun bertahap).

### 1.4 Rumus perhitungan (dari formula Excel)

```
Capaian per kompetensi = Σ (bobot metode × skor metode)     -- metode yg mencakup kompetensi itu, totalnya = 100%
Total Skor              = Σ capaian kompetensi terpilih       -- bukan selalu 9, ikut kompetensi Target Jabatan
Total Standar           = Σ level standar TIAP kompetensi terpilih   -- tiap kompetensi boleh beda standar (bab 3.1), BUKAN satu level dikali jumlah kompetensi
JPM                     = Total Skor / Total Standar
```

Rekomendasi berdasarkan JPM:

| JPM | Hasil |
|---|---|
| ≥ 80% | **Memenuhi Syarat** |
| 68% – < 80% | **Masih Memenuhi Syarat** |
| < 68% | **Kurang Memenuhi Syarat** |

### 1.5 Konversi indikator → skor (sheet *Mapping Skor*)

Skor ditentukan dari **berapa indikator perilaku pada suatu level yang terpenuhi** (tiap level punya 3 indikator: n.1, n.2, n.3). Pola dari data:

| Indikator terpenuhi di level *n* | Skor |
|---|---|
| 1 indikator (mis. `4.2`) | n − 0.75 (→ 3.25) |
| 2 indikator (mis. `4.1 / 4.2`) | n − 0.25 (→ 3.75) |
| 3 indikator (mis. `3.1/3.2/3.3`) | n (→ 3.00) |

**Peluang perbaikan di aplikasi:** asesor cukup mencentang indikator yang terpenuhi (dari kamus kompetensi), skor dihitung otomatis oleh sistem — menghilangkan inkonsistensi input manual di Excel.

> **Catatan implementasi (di luar perubahan v2 bab ini):** mekanisme final yang diimplementasikan sedikit berbeda dari pola `n.1/n.2/n.3` di atas — asesor memilih satu **kriteria dari Skala Nilai** (`kegiatan_skala_nilai_opsi`, dibuat admin per Target Jabatan, bab 1.6 & 3.1) yang skornya sudah ditentukan, bukan mencentang beberapa indikator lalu dihitung lewat tabel `mapping_skor`. Tujuannya sama (skor tidak diketik manual), caranya lebih fleksibel karena kriteria per kompetensi bisa disesuaikan tiap Target Jabatan.

### 1.6 Target Jabatan — satu kegiatan, banyak jabatan (perubahan proses bisnis v2)

**Masalah pada desain v1:** satu Kegiatan Asesmen hanya punya satu `jabatan_target` & satu `level_standar`, padahal di lapangan satu batch seleksi bisa mencakup **beberapa jabatan berbeda sekaligus** (mis. seleksi serentak untuk Kepala Dinas A dan Kepala Dinas B), yang masing-masing punya standar kompetensi, metode & bobot, dan peserta sendiri.

**Desain v2:** jabatan target dipisah jadi entitas sendiri, **Target Jabatan**, sebagai anak dari Kegiatan (satu Kegiatan → banyak Target Jabatan). Kegiatan sendiri sekarang hanya jadi *wadah* (judul, tujuan, tanggal); semua hal yang tadinya melekat di level kegiatan turun ke level Target Jabatan:

| Sebelumnya (v1, di level Kegiatan) | Sekarang (v2, di level Target Jabatan) |
|---|---|
| `kegiatan.jabatan_target`, `kegiatan.level_standar` | `kegiatan_jabatan.nama_jabatan`, `kegiatan_jabatan.level_standar` |
| `kegiatan_metode` (metode & bobot) | pindah ke `kegiatan_jabatan_metode` |
| Kompetensi yang dipakai — implisit "selalu 9" | eksplisit lewat `kegiatan_jabatan_kompetensi` (subset dari katalog 9 kompetensi master) |
| `kegiatan_skala_nilai` / `kegiatan_kompetensi_skala_nilai` | pindah scope ke Target Jabatan (kriteria skor bisa beda per jabatan/level) |
| `kegiatan_peserta.jabatan_target`, `.level_kompetensi` (teks bebas per peserta) | dihapus — otomatis ikut Target Jabatan yang dilamar peserta (`kegiatan_peserta` sekarang menunjuk `kegiatan_jabatan`, bukan `kegiatan` langsung) |
| Status workflow (`draft` → ... → `final`) di `kegiatan.status` | pindah ke `kegiatan_jabatan.status` — tiap Target Jabatan berjalan lewat tahapannya sendiri, tidak saling menunggu. Kegiatan **tidak punya kolom status pengganti** — tabel daftar kegiatan menghitung ringkasan on-the-fly dari status anak-anaknya (mis. "2 dari 3 final") |
| Dokumen resmi (`dokumen.kegiatan_id`) — satu dokumen mewakili seluruh kegiatan | `dokumen.kegiatan_jabatan_id` — satu dokumen resmi per Target Jabatan |

**Alur baru di UI:**
1. Admin membuat Kegiatan (cuma judul, tujuan, metode asesmen label bebas, tanggal) — **tanpa** input jabatan target di form ini.
2. Buka detail kegiatan → daftar Target Jabatan (kosong di awal) → admin **tambah Target Jabatan** (nama jabatan, level standar).
3. Klik satu Target Jabatan → masuk ke halaman dengan tab: **Ringkasan, Nilai Indikator, Plotting Asesor, Input SJT, Rekap Hasil** — persis modul yang sebelumnya ada di level Kegiatan, sekarang beroperasi di level Target Jabatan.
4. Tab **Ringkasan** memuat: info dasar, **Metode & Bobot** (bebas disusun per metode, 0-100% masing-masing — TIDAK ada validasi total flat, lihat 1.3), **Kompetensi Simulasi** (pilih subset dari katalog kompetensi — baru), **Kompetensi per Metode** (matrix, atur sendiri kompetensi mana yang benar-benar dinilai tiap metode — baru), **Bobot Penilaian** (read-only, pratinjau hasil hitung total bobot per kompetensi dikelompokkan per kategori — baru), dan daftar peserta Target Jabatan ini.

**Keputusan desain (dikonfirmasi):**
- **Dokumen resmi** — satu dokumen per **Target Jabatan** (bukan gabungan per Kegiatan). `dokumen.kegiatan_id` diganti `dokumen.kegiatan_jabatan_id` (lihat 3.1).
- **Status kegiatan** — Kegiatan **tidak punya kolom status sendiri** (tidak disimpan). Tabel daftar kegiatan (`/kegiatan`) menghitung **status ringkasan on-the-fly** dari status semua Target Jabatan di dalamnya, ditampilkan sbg breakdown (mis. "2 dari 3 Target Jabatan final") — bukan satu nilai enum tunggal, karena tiap Target Jabatan bisa berbeda status.
- **Skala Nilai** — ikut pindah scope ke Target Jabatan, sesuai desain awal (kriteria skor per kompetensi bisa beda per level standar jabatan).
- **Cakupan kompetensi per metode** — kamus master `metode_kompetensi` (mis. "AK menilai kompetensi 1–5") cuma jadi **nilai default** saat Target Jabatan dibuat. Admin bisa mengubahnya sendiri per Target Jabatan lewat `kegiatan_jabatan_metode_kompetensi`, karena tidak semua Target Jabatan menilai kompetensi yang sama lewat metode yang sama — mis. AK di Target Jabatan A menilai kompetensi 1–5, tapi di Target Jabatan B cuma 1–3. Baris di sini dibatasi harus subset dari metode yang dipilih (Metode & Bobot) dan kompetensi yang dipilih (Kompetensi Simulasi) Target Jabatan yang sama.
- **Skala Nilai default** — admin bisa atur satu template Skala Nilai default di `/master` (`skala_nilai_default` + `skala_nilai_default_opsi`), disalin & diterapkan ke semua kompetensi saat Target Jabatan baru dibuat — sama pola dgn `Metode.bobot_default`. Kosong = Target Jabatan baru dibuat tanpa Skala Nilai (perilaku sebelum fitur ini ada). Cuma titik awal, admin bebas menyusun ulang (pisah jadi beberapa skala per kompetensi, dst.) lewat tab Nilai Indikator.
- **Kunci pengaturan sejak berlangsung** — sejak status Target Jabatan naik ke `berlangsung` (asesor mulai menilai), pengaturan yang memengaruhi perhitungan hasil **dikunci**: Level Standar, Metode & Bobot, Kompetensi Simulasi, Kompetensi per Metode, dan Nilai Indikator (Skala Nilai + pemetaannya). Mengubahnya di tengah asesmen berjalan bisa bikin data yang sudah disubmit asesor jadi tidak konsisten (skor dihitung ulang diam-diam, atau submit yang tadinya lengkap jadi dianggap kurang). Nama Jabatan (teks, tidak memengaruhi hitungan) TIDAK ikut dikunci. Diberlakukan di dua lapis: ditolak di service (`pengaturanTerkunci()`, features/kegiatan/service.ts) dan kontrol UI otomatis `disabled` — lihat `daftar perubahan yang diantisipasi` di bawah utk detail per pengaturan.

---

## 2. Arsitektur Sistem

```mermaid
flowchart LR
    U[Browser<br/>Admin / Asesor / Pimpinan] -->|HTTPS 443| N[Nginx<br/>reverse proxy · SSL · rate limit · gzip]
    N -->|/| A[Next.js App :3000<br/>App Router + Server Actions/API]
    N -->|/storage| M[(MinIO :9000<br/>object storage)]
    A --> P[(PostgreSQL :5432<br/>data utama)]
    A --> R[(Redis :6379)]
    A -->|PASETO service token| S[Notif Service :4000<br/>Express.js REST API]
    W[Worker BullMQ<br/>export · import · sign PDF] --> P
    W --> M
    W --> R
    S --> SMTP[SMTP Server<br/>email]
    S --> WA[WhatsApp<br/>wwebjs / Cloud API official]
    R -.-> R1[Session & token store]
    R -.-> R2[Cache rekap & dashboard]
    R -.-> R3[Queue job berat]
    R -.-> R4[Lock edit penilaian]
```

**Peran tiap komponen:**

- **Next.js** — satu aplikasi fullstack: UI (React Server Components) + backend (Server Actions / Route Handlers). Auth credentials + RBAC per role.
- **PASETO (v4)** — pengganti JWT untuk semua token: (1) **access token** user (`v4.local`, terenkripsi, umur pendek ~15 menit) di httpOnly cookie + refresh session di Redis, (2) **service token** antar-layanan (Next.js/worker → notif service) sehingga microservice hanya menerima request bertanda tangan sah, (3) token tautan sekali pakai (reset password, undangan asesor). PASETO dipilih karena tidak punya kelemahan `alg: none`/downgrade seperti JWT.
- **PostgreSQL** — sumber kebenaran: master data, penilaian, hasil final. Skor agregat dihitung di sisi server lalu **di-snapshot** saat kegiatan difinalkan.
- **Redis** — (1) session login, (2) cache rekap/dashboard (invalidate saat ada penilaian baru), (3) BullMQ untuk job berat: import Excel, generate & tanda tangan PDF, antrian notifikasi, (4) lock edit lembar penilaian.
- **MinIO** — object storage (S3-compatible) untuk semua file: hasil export rekap Excel/PDF, dokumen laporan bertanda tangan, file import peserta, foto/lampiran. Akses file lewat **presigned URL** berumur pendek (tidak ada file publik permanen). Bucket: `imports/`, `exports/`, `dokumen-resmi/`.
- **Notif Service (Express.js)** — microservice REST API terpisah untuk semua pengiriman keluar: **email via SMTP** (nodemailer) dan **WhatsApp** dengan dua provider yang bisa dipilih dari menu konfigurasi admin: `wwebjs` (non-official, whatsapp-web.js, login scan QR, gratis) atau `official` (WhatsApp Business Cloud API, pakai token Meta). Endpoint dilindungi PASETO service token; punya antrian retry sendiri + log status kirim.
- **Nginx** — TLS termination, reverse proxy ke Next.js & MinIO, rate limiting endpoint login, gzip.

---

## 3. Skema Database (ERD)

```mermaid
erDiagram
    users ||--o{ penugasan_asesor : "sebagai asesor"
    users ||--o{ penilaian : "menilai"
    kegiatan ||--o{ kegiatan_jabatan : ""
    kegiatan_jabatan ||--o{ kegiatan_jabatan_metode : ""
    kegiatan_jabatan ||--o{ kegiatan_jabatan_kompetensi : ""
    kegiatan_jabatan ||--o{ kegiatan_jabatan_metode_kompetensi : ""
    kegiatan_jabatan ||--o{ kegiatan_peserta : ""
    kegiatan_jabatan ||--o{ kegiatan_skala_nilai : ""
    metode ||--o{ kegiatan_jabatan_metode : ""
    metode ||--o{ metode_kompetensi : ""
    metode ||--o{ kegiatan_jabatan_metode_kompetensi : ""
    kompetensi ||--o{ metode_kompetensi : ""
    kompetensi ||--o{ kegiatan_jabatan_kompetensi : ""
    kompetensi ||--o{ kegiatan_jabatan_metode_kompetensi : ""
    kegiatan_skala_nilai ||--o{ kegiatan_skala_nilai_opsi : ""
    peserta ||--o{ kegiatan_peserta : ""
    kegiatan_peserta ||--o{ penugasan_asesor : ""
    kegiatan_peserta ||--o{ penilaian : ""
    kegiatan_peserta ||--o| hasil_peserta : ""
    metode ||--o{ penilaian : ""
    kompetensi ||--o{ penilaian : ""
    kegiatan_skala_nilai_opsi ||--o{ penilaian : ""
    hasil_peserta ||--o{ hasil_kompetensi : ""
    kompetensi ||--o{ hasil_kompetensi : ""

    users { uuid id PK "role: super_admin|admin|asesor|pimpinan" }
    kegiatan { uuid id PK "wadah batch asesmen (judul, tanggal) — TIDAK punya jabatan/status sendiri lagi, lihat 1.6" }
    kegiatan_jabatan { uuid id PK "Target Jabatan dalam kegiatan — nama, level standar, status workflow (baru, v2)" }
    peserta { uuid id PK "NIP unik" }
    kegiatan_peserta { uuid id PK "peserta melamar ke satu Target Jabatan" }
    metode { int id PK "SJT, AK, LGD, INTRAY, WAWANCARA" }
    kompetensi { int id PK "katalog master, maks 9" }
    kegiatan_jabatan_kompetensi { uuid id PK "subset kompetensi dipakai Target Jabatan ini (baru, v2)" }
    kegiatan_jabatan_metode_kompetensi { uuid id PK "cakupan kompetensi tiap metode, khusus Target Jabatan ini (baru, v2)" }
    kegiatan_skala_nilai { uuid id PK "kriteria+skor, scope Target Jabatan" }
    penugasan_asesor { uuid id PK "plotting asesor per metode" }
    penilaian { uuid id PK "evidence + skor per kompetensi" }
    hasil_peserta { uuid id PK "snapshot JPM & rekomendasi" }
```

### 3.1 DDL PostgreSQL

```sql
-- ===== Master & Auth =====

CREATE TYPE user_role AS ENUM ('admin', 'asesor', 'pimpinan');
CREATE TYPE status_kegiatan AS ENUM ('draft', 'persiapan', 'berlangsung', 'review', 'final');
CREATE TYPE status_penilaian AS ENUM ('draft', 'submitted');
CREATE TYPE rekomendasi AS ENUM ('MEMENUHI_SYARAT', 'MASIH_MEMENUHI_SYARAT', 'KURANG_MEMENUHI_SYARAT');

CREATE TABLE users (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    nama          text NOT NULL,
    email         citext NOT NULL UNIQUE,
    password_hash text NOT NULL,
    role          user_role NOT NULL,
    is_active     boolean NOT NULL DEFAULT true,
    created_at    timestamptz NOT NULL DEFAULT now(),
    updated_at    timestamptz NOT NULL DEFAULT now()
);

-- Kompetensi manajerial & sosial kultural (katalog master, admin bisa tambah
-- lewat /master — subset yang dipakai tiap Target Jabatan diatur lewat
-- kegiatan_jabatan_kompetensi, bab 1.6)
CREATE TABLE kompetensi (
    id       smallint PRIMARY KEY,
    kode     text NOT NULL UNIQUE,        -- 'INT', 'KS', 'KOM', ...
    nama     text NOT NULL,               -- 'Integritas', ...
    urutan   smallint NOT NULL,
    kategori kategori_kompetensi NOT NULL DEFAULT 'manajerial', -- manajerial | sosial_kultural | teknis (1.2)
    aktif    boolean NOT NULL DEFAULT true -- nonaktif = tak lagi ditawarkan sbg pilihan baru, BUKAN dihapus
);

-- Metode penilaian
CREATE TABLE metode (
    id           smallint PRIMARY KEY,
    kode         text NOT NULL UNIQUE,  -- 'SJT','AK','LGD','INTRAY','WAWANCARA'
    nama         text NOT NULL,
    input_oleh   user_role NOT NULL,    -- SJT: admin, lainnya: asesor
    bobot_default numeric(5,2) NOT NULL -- nilai awal saat Target Jabatan baru dibuat; bisa diubah bebas (lihat kegiatan_jabatan_metode)
);

-- Kompetensi apa saja yang BISA dinilai oleh tiap metode (kamus master;
-- irisan dgn kegiatan_jabatan_kompetensi menentukan kompetensi aktual yg tampil)
CREATE TABLE metode_kompetensi (
    metode_id     smallint REFERENCES metode(id),
    kompetensi_id smallint REFERENCES kompetensi(id),
    PRIMARY KEY (metode_id, kompetensi_id)
);

-- Template Skala Nilai default (dikelola di /master) — disalin ke
-- kegiatan_skala_nilai saat Target Jabatan baru dibuat, sama pola dgn
-- metode.bobot_default. Tidak dirujuk langsung oleh penilaian mana pun
-- (nilainya cuma DISALIN), jadi bebas diubah kapan saja tanpa menyentuh data
-- historis.
CREATE TABLE skala_nilai_default (
    id   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    nama text NOT NULL
);

CREATE TABLE skala_nilai_default_opsi (
    id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    skala_nilai_default_id uuid NOT NULL REFERENCES skala_nilai_default(id) ON DELETE CASCADE,
    label                  text NOT NULL,
    skor                   numeric(4,2) NOT NULL,
    urutan                 smallint NOT NULL
);

-- ===== Kegiatan (batch asesmen) & Target Jabatan (bab 1.6, v2) =====

-- Kegiatan = wadah batch (judul, tujuan, tanggal). TIDAK lagi punya
-- jabatan_target/level_standar/status sendiri — semua pindah ke kegiatan_jabatan.
CREATE TABLE kegiatan (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    judul           text NOT NULL,
    tujuan          text,
    metode_asesmen  text,                     -- label bebas, mis. 'Assessment Center Metode Sedang'
    tanggal_mulai   date,
    tanggal_selesai date,
    created_by      uuid REFERENCES users(id),
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now()
);

-- Target Jabatan: satu kegiatan bisa punya BANYAK baris ini (baru, v2).
-- Anchor bagi metode&bobot, kompetensi simulasi, skala nilai, peserta,
-- plotting, penilaian, dan status workflow-nya SENDIRI.
CREATE TABLE kegiatan_jabatan (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    kegiatan_id   uuid NOT NULL REFERENCES kegiatan(id) ON DELETE CASCADE,
    nama_jabatan  text NOT NULL,
    level_standar smallint NOT NULL DEFAULT 4, -- nilai AWAL disalin ke kompetensi baru; level efektif ada di kegiatan_jabatan_kompetensi.level_standar
    status        status_kegiatan NOT NULL DEFAULT 'draft',
    created_at    timestamptz NOT NULL DEFAULT now(),
    updated_at    timestamptz NOT NULL DEFAULT now()
);

-- Metode + bobot dalam SATU Target Jabatan (bebas disusun per metode, 0-100
-- masing-masing — TIDAK divalidasi total flat, yg harus 100 adalah total
-- bobot PER KOMPETENSI lewat kegiatan_jabatan_metode_kompetensi, lihat 1.3)
CREATE TABLE kegiatan_jabatan_metode (
    kegiatan_jabatan_id uuid REFERENCES kegiatan_jabatan(id) ON DELETE CASCADE,
    metode_id           smallint REFERENCES metode(id),
    bobot               numeric(5,2) NOT NULL,
    PRIMARY KEY (kegiatan_jabatan_id, metode_id)
);

-- Kompetensi mana (dari katalog master) yang dipakai simulasi Target Jabatan
-- ini — baru, v2. Menentukan kompetensi apa yang muncul di lembar penilaian
-- & input SJT. level_standar di SINI (bukan lagi cuma di kegiatan_jabatan) —
-- tiap kompetensi boleh punya standar berbeda; Total Standar (bab 1.4) =
-- SUM level_standar tiap baris, bukan satu level dikali jumlah kompetensi.
CREATE TABLE kegiatan_jabatan_kompetensi (
    kegiatan_jabatan_id uuid REFERENCES kegiatan_jabatan(id) ON DELETE CASCADE,
    kompetensi_id       smallint REFERENCES kompetensi(id),
    level_standar       smallint NOT NULL DEFAULT 4,
    PRIMARY KEY (kegiatan_jabatan_id, kompetensi_id)
);

-- Kompetensi mana yang BENAR-BENAR dinilai tiap metode, khusus Target
-- Jabatan ini — baru, v2. Titik awalnya disalin dari kamus master
-- metode_kompetensi saat Target Jabatan dibuat, tapi admin bebas
-- mengubahnya sendiri per Target Jabatan (bab 1.6). Baris harus subset dari
-- metode yang dipilih di kegiatan_jabatan_metode & kompetensi yang dipilih
-- di kegiatan_jabatan_kompetensi milik Target Jabatan yang sama (divalidasi
-- di aplikasi, bukan lewat FK komposit).
CREATE TABLE kegiatan_jabatan_metode_kompetensi (
    kegiatan_jabatan_id uuid REFERENCES kegiatan_jabatan(id) ON DELETE CASCADE,
    metode_id           smallint REFERENCES metode(id),
    kompetensi_id       smallint REFERENCES kompetensi(id),
    PRIMARY KEY (kegiatan_jabatan_id, metode_id, kompetensi_id)
);

-- Skala Nilai: satu set kriteria+skor berdiri sendiri, dibuat admin PER
-- TARGET JABATAN (kriteria bisa beda per level standar). Dipetakan ke satu
-- atau lebih kompetensi lewat kegiatan_kompetensi_skala_nilai.
CREATE TABLE kegiatan_skala_nilai (
    id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    kegiatan_jabatan_id uuid NOT NULL REFERENCES kegiatan_jabatan(id) ON DELETE CASCADE,
    nama                text NOT NULL
);

-- Baris kriteria (label + skor) di dalam satu Skala Nilai
CREATE TABLE kegiatan_skala_nilai_opsi (
    id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    skala_nilai_id uuid NOT NULL REFERENCES kegiatan_skala_nilai(id) ON DELETE CASCADE,
    label          text NOT NULL,
    skor           numeric(4,2) NOT NULL,
    urutan         smallint NOT NULL
);

-- Pemetaan: kompetensi mana memakai Skala Nilai mana, dalam satu Target Jabatan
CREATE TABLE kegiatan_kompetensi_skala_nilai (
    kegiatan_jabatan_id uuid NOT NULL REFERENCES kegiatan_jabatan(id) ON DELETE CASCADE,
    kompetensi_id       smallint NOT NULL REFERENCES kompetensi(id),
    skala_nilai_id      uuid NOT NULL REFERENCES kegiatan_skala_nilai(id) ON DELETE CASCADE,
    PRIMARY KEY (kegiatan_jabatan_id, kompetensi_id)
);

-- ===== Peserta =====

CREATE TABLE peserta (
    id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    nip              text NOT NULL UNIQUE,
    nama             text NOT NULL,
    jabatan_saat_ini text,
    unit_kerja       text,
    created_at       timestamptz NOT NULL DEFAULT now()
);

-- Peserta melamar ke SATU Target Jabatan (bukan langsung ke kegiatan) —
-- jabatan & level kompetensi otomatis ikut kegiatan_jabatan yang dipilih,
-- tidak lagi diinput ulang per peserta (beda dari v1).
CREATE TABLE kegiatan_peserta (
    id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    kegiatan_jabatan_id uuid NOT NULL REFERENCES kegiatan_jabatan(id) ON DELETE CASCADE,
    peserta_id          uuid NOT NULL REFERENCES peserta(id),
    no_urut             smallint,
    UNIQUE (kegiatan_jabatan_id, peserta_id)
);

-- Plotting: asesor mana menangani metode apa untuk peserta mana
CREATE TABLE penugasan_asesor (
    id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    kegiatan_peserta_id uuid NOT NULL REFERENCES kegiatan_peserta(id) ON DELETE CASCADE,
    metode_id           smallint NOT NULL REFERENCES metode(id),
    asesor_id           uuid NOT NULL REFERENCES users(id),
    UNIQUE (kegiatan_peserta_id, metode_id)   -- satu asesor per metode per peserta
);

-- ===== Penilaian =====

CREATE TABLE penilaian (
    id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    kegiatan_peserta_id uuid NOT NULL REFERENCES kegiatan_peserta(id) ON DELETE CASCADE,
    metode_id           smallint NOT NULL REFERENCES metode(id),
    kompetensi_id       smallint NOT NULL REFERENCES kompetensi(id),
    dinilai_oleh        uuid NOT NULL REFERENCES users(id),   -- asesor / admin (SJT)
    evidence            text,                                 -- narasi/indikator bebas dari editor WYSIWYG
    skala_nilai_opsi_id uuid REFERENCES kegiatan_skala_nilai_opsi(id), -- null utk SJT (admin input skor langsung)
    skor                numeric(4,2) NOT NULL,
    status              status_penilaian NOT NULL DEFAULT 'draft',
    submitted_at        timestamptz,
    created_at          timestamptz NOT NULL DEFAULT now(),
    updated_at          timestamptz NOT NULL DEFAULT now(),
    UNIQUE (kegiatan_peserta_id, metode_id, kompetensi_id)
);

-- ===== Hasil (snapshot saat finalisasi) =====

CREATE TABLE hasil_peserta (
    id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    kegiatan_peserta_id uuid NOT NULL UNIQUE REFERENCES kegiatan_peserta(id),
    total_skor          numeric(6,3) NOT NULL,    -- mis. 29.425
    total_standar       numeric(6,2) NOT NULL,    -- mis. 36
    jpm                 numeric(6,4) NOT NULL,    -- mis. 0.8174
    rekomendasi         rekomendasi NOT NULL,
    generated_at        timestamptz NOT NULL DEFAULT now(),
    generated_by        uuid REFERENCES users(id)
);

CREATE TABLE hasil_kompetensi (
    hasil_peserta_id uuid REFERENCES hasil_peserta(id) ON DELETE CASCADE,
    kompetensi_id    smallint REFERENCES kompetensi(id),
    capaian          numeric(5,3) NOT NULL,       -- mis. 3.275
    PRIMARY KEY (hasil_peserta_id, kompetensi_id)
);

-- ===== Dokumen & Tanda Tangan (file di MinIO) =====

CREATE TYPE status_dokumen AS ENUM ('draft', 'menunggu_ttd', 'ditandatangani', 'dibatalkan');
CREATE TYPE metode_ttd AS ENUM ('digital_signature', 'bsre');  -- node-signpdf lokal / TTE BSrE

CREATE TABLE dokumen (
    id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    kegiatan_jabatan_id uuid REFERENCES kegiatan_jabatan(id), -- (v2) satu dokumen resmi per Target Jabatan, bukan per Kegiatan
    jenis               text NOT NULL,               -- 'rekap_penilaian','laporan_individu','ba_pleno'
    nama_file           text NOT NULL,
    object_key          text NOT NULL,               -- lokasi di MinIO, mis. 'exports/2026/rekap-xxx.pdf'
    mime                text NOT NULL,
    ukuran              bigint,
    sha256              text NOT NULL,               -- hash isi file utk verifikasi integritas
    status              status_dokumen NOT NULL DEFAULT 'draft',
    created_by          uuid REFERENCES users(id),
    created_at          timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE dokumen_ttd (
    id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    dokumen_id         uuid NOT NULL REFERENCES dokumen(id),
    ditandatangani_oleh uuid NOT NULL REFERENCES users(id),   -- pimpinan
    metode             metode_ttd NOT NULL,
    kode_verifikasi    text NOT NULL UNIQUE,   -- dicetak sbg QR di PDF -> /verify/[kode]
    signed_object_key  text NOT NULL,          -- PDF bertanda tangan di MinIO
    signed_sha256      text NOT NULL,
    catatan            text,
    signed_at          timestamptz NOT NULL DEFAULT now()
);

-- ===== Notifikasi (dikirim via Notif Service) =====

CREATE TYPE kanal_notif AS ENUM ('email', 'whatsapp');
CREATE TYPE status_notif AS ENUM ('antri', 'terkirim', 'gagal');

CREATE TABLE notifikasi (
    id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    kanal      kanal_notif NOT NULL,
    penerima   text NOT NULL,                -- email / nomor WA
    user_id    uuid REFERENCES users(id),
    template   text NOT NULL,                -- 'kredensial_asesor','tugas_baru','dokumen_ttd'
    isi        jsonb NOT NULL,               -- payload template
    provider   text,                         -- 'smtp' | 'wwebjs' | 'official'
    status     status_notif NOT NULL DEFAULT 'antri',
    error      text,
    dikirim_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- ===== Audit =====

CREATE TABLE audit_log (
    id         bigserial PRIMARY KEY,
    user_id    uuid REFERENCES users(id),
    aksi       text NOT NULL,          -- 'penilaian.submit', 'kegiatan.final', ...
    entitas    text NOT NULL,
    entitas_id text,
    detail     jsonb,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_penilaian_asesor   ON penilaian (dinilai_oleh, status);
CREATE INDEX idx_penilaian_peserta  ON penilaian (kegiatan_peserta_id);
CREATE INDEX idx_penugasan_asesor   ON penugasan_asesor (asesor_id);
CREATE INDEX idx_dokumen_jabatan    ON dokumen (kegiatan_jabatan_id, jenis);
CREATE INDEX idx_notifikasi_status  ON notifikasi (status, kanal);
CREATE INDEX idx_audit_entitas      ON audit_log (entitas, entitas_id);
```

### 3.2 Catatan desain

- **Skor live dihitung on-the-fly** (query agregasi + cache Redis) selama Target Jabatan berjalan; `hasil_peserta`/`hasil_kompetensi` hanya diisi saat admin **memfinalkan** Target Jabatan yang bersangkutan → hasil tidak berubah walau master data berubah di kemudian hari.
- `peserta` dipisah dari `kegiatan_peserta` agar satu pegawai bisa ikut beberapa batch/Target Jabatan tanpa duplikasi data induk.
- **(v2)** `kegiatan_jabatan` memisahkan jabatan target dari kegiatan — satu kegiatan bisa punya banyak Target Jabatan, masing-masing dengan level standar, metode & bobot, kompetensi simulasi, skala nilai, peserta, dokumen resmi, dan status workflow sendiri (lihat bab 1.6 untuk alasan & rincian keputusan desain).
- `kegiatan_jabatan_metode.bobot` memungkinkan tiap Target Jabatan memakai bobot berbeda tanpa mengubah kode — divalidasi aplikasi agar totalnya tidak lebih dari 100%.
- **(v2)** `kegiatan_jabatan_kompetensi` membuat jumlah kompetensi yang dinilai fleksibel per Target Jabatan (tidak selalu 9) — otomatis memengaruhi kompetensi yang muncul di lembar penilaian/SJT dan pembagi `Total Standar` (bab 1.4).
- Narasi bebas evidence + pemilihan kriteria dari `kegiatan_skala_nilai_opsi` (bukan kamus indikator baku bergaya `4.1/4.2`) menggantikan kolom `Indikator` di Excel — skor tetap otomatis mengikuti skor yang melekat pada opsi yang dipilih, bukan diketik manual asesor.

---

## 4. Alur Proses Bisnis

### 4.1 Alur utama (end-to-end)

```mermaid
flowchart TD
    A[Admin membuat Kegiatan<br/>judul, tujuan, tanggal — TANPA jabatan target] --> A2[Tambah satu/lebih Target Jabatan<br/>nama jabatan, level standar]
    A2 --> B[Per Target Jabatan: set metode & bobot<br/>bebas disusun, dikunci maks 100%]
    B --> B2[Pilih kompetensi simulasi<br/>subset dari katalog 9 kompetensi, tak selalu 9]
    B2 --> C[Import peserta ke Target Jabatan ini dari Excel<br/>+ registrasi/import akun asesor]
    C --> D[Plotting: assign asesor<br/>per metode per peserta]
    D --> E{Target Jabatan dimulai<br/>status: berlangsung}
    E --> F1[Admin input skor SJT<br/>kompetensi terpilih per peserta]
    E --> F2[Asesor mengisi lembar penilaian<br/>evidence + pilih kriteria skala nilai → skor otomatis]
    F2 --> G[Asesor submit per metode<br/>penilaian terkunci]
    F1 --> H
    G --> H[Sistem hitung capaian per kompetensi,<br/>Total Skor, JPM, Rekomendasi]
    H --> I[Admin monitor progres & verifikasi<br/>dashboard kelengkapan penilaian]
    I --> J{Semua penilaian lengkap?}
    J -- belum --> F2
    J -- ya --> K[Finalisasi Target Jabatan<br/>snapshot ke hasil_peserta]
    K --> L[Generate PDF rekap/laporan<br/>simpan ke MinIO]
    L --> M[Pimpinan tanda tangan digital<br/>PDF resmi + QR verifikasi]
    M --> O[Distribusi: unduh presigned URL,<br/>notifikasi email/WhatsApp]
```

> Tahapan B–K (metode&bobot sampai finalisasi) berjalan **per Target Jabatan** — Target Jabatan lain dalam kegiatan yang sama tidak saling menunggu (lihat bab 1.6).

### 4.2 Alur per peran

**Super Admin (akun root, bootstrap dari `.env`)**
1. Satu-satunya cara akun ini ada: isi `SUPER_ADMIN_EMAIL`/`SUPER_ADMIN_PASSWORD` (opsional `SUPER_ADMIN_NAMA`) di `.env`, lalu jalankan `npx prisma db seed` — idempotent, aman dijalankan ulang (mis. utk rotasi password lewat `.env`). Tidak pernah muncul sbg pilihan role di form Manajemen Pengguna.
2. Hak akses sama seperti Admin (superuser ke semua rute) — bedanya akun super_admin **tidak bisa dihapus atau dinonaktifkan** oleh siapa pun lewat Manajemen Pengguna, dan rolenya hanya bisa diubah oleh sesama super_admin (mencegah proteksi ini diakali lewat "turunkan role dulu, baru hapus").
3. **Satu-satunya role yang boleh membuat akun Admin baru** (lihat poin 4 di alur Admin di bawah).

**Admin (Sekretariat/Panitia)**
1. Login → buat Kegiatan (judul, tujuan, tanggal — data dari sheet *data Batch Peserta* minus jabatan target).
2. Buka kegiatan → tambah satu atau lebih **Target Jabatan** (nama jabatan, level standar).
3. Per Target Jabatan (tab Ringkasan): pilih metode + bobot (bebas disusun, dikunci maksimal 100%), dan pilih **kompetensi simulasi** (subset dari katalog 9 kompetensi — tidak wajib semua).
4. Tambah peserta ke Target Jabatan tsb satu-satu, atau **import massal via upload Excel**: file dibaca & ditampilkan sbg **pratinjau** dulu (tiap baris ditandai valid/duplikat/error, admin centang mana yang mau disimpan — select-all tersedia), lalu ada konfirmasi sekali lagi sebelum benar-benar disimpan. Duplikat (NIP sudah terdaftar di Target Jabatan ini, atau muncul dobel dalam file) TIDAK diblokir otomatis — admin tetap bisa pilih tetap mengimpornya (memperbarui data lama, bukan menggandakan baris). Diproses langsung di request (belum lewat job queue — jumlah peserta per Target Jabatan realistis kecil; job queue disiapkan utk kebutuhan lain yang lebih berat, mis. generate/tanda tangan PDF).
5. Buat/import akun asesor & pimpinan → sistem kirim email kredensial (job queue). **Tidak bisa membuat akun Admin/Super Admin baru** — pembuatan akun Admin hanya bisa dilakukan oleh Super Admin.
6. Plotting asesor (tab Plotting Asesor): tetapkan siapa menilai simulasi apa untuk peserta siapa, dalam Target Jabatan tsb.
7. Input nilai SJT (tab Input SJT) per peserta per kompetensi terpilih.
8. Pantau dashboard progres (berapa % lembar terisi per asesor/metode) — tab Rekap Hasil per Target Jabatan.
9. Setelah lengkap → finalisasi Target Jabatan → export rekap (format meniru sheet *Lembar Penilaian JPT*).

**Asesor**
1. Login → lihat daftar tugas: peserta × metode yang di-assign kepadanya.
2. Buka lembar penilaian satu peserta-metode → untuk tiap kompetensi terpilih (bab 1.6) yang dicakup metode itu:
   - tulis **Evidence** (narasi perilaku yang teramati),
   - **pilih kriteria** dari Skala Nilai kompetensi tsb (dibuat admin per Target Jabatan),
   - **skor otomatis** mengikuti skor yang melekat pada kriteria yang dipilih.
3. Simpan draft (bisa dicicil) → **Submit** ketika final (terkunci; buka kunci hanya oleh admin).

**Pimpinan / Panitia Seleksi**
1. Login → dashboard hasil: peringkat JPM, rekomendasi per peserta, detail capaian per kompetensi terpilih Target Jabatan (grafik radar), unduh laporan.
2. **Menandatangani dokumen resmi** yang diajukan admin (rekap final, berita acara) — lihat alur 4.5.

### 4.3 Sequence perhitungan skor

```mermaid
sequenceDiagram
    participant As as Asesor
    participant App as Next.js
    participant PG as PostgreSQL
    participant Rd as Redis

    As->>App: Submit penilaian (evidence + pilih kriteria skala nilai)
    App->>PG: Validasi penugasan & catat skor dari kegiatan_skala_nilai_opsi terpilih
    App->>PG: UPDATE penilaian SET status='submitted'
    App->>Rd: DEL cache rekap kegiatan_jabatan
    Note over App: Saat rekap dibuka
    App->>Rd: GET rekap:kegiatan_jabatan_id
    alt cache miss
        App->>PG: Agregasi Σ(bobot × skor) per kompetensi terpilih, JPM, rekomendasi
        App->>Rd: SET rekap:kegiatan_jabatan_id (TTL / sampai invalidate)
    end
    App-->>As: Tampilkan rekap
```

### 4.4 Status workflow Target Jabatan

**(v2)** Status workflow melekat di **`kegiatan_jabatan.status`**, bukan lagi di Kegiatan — tiap Target Jabatan berjalan lewat tahapannya sendiri, tidak saling menunggu Target Jabatan lain dalam kegiatan yang sama:

`draft` → `persiapan` (peserta & asesor di-plotting) → `berlangsung` (penilaian dibuka) → `review` (penilaian ditutup, admin verifikasi) → `final` (snapshot hasil, laporan bisa diterbitkan).

> **Keputusan (bab 1.6):** Kegiatan tidak punya kolom status sendiri — tabel daftar kegiatan (`/kegiatan`) menampilkan ringkasan status yang dihitung **on-the-fly** dari status semua Target Jabatan di dalamnya (mis. "2 dari 3 Target Jabatan final").

### 4.5 Alur pengesahan dokumen (tanda tangan PDF oleh Pimpinan)

```mermaid
sequenceDiagram
    participant Ad as Admin
    participant W as Worker
    participant Mi as MinIO
    participant Pi as Pimpinan
    participant NS as Notif Service

    Ad->>W: Ajukan dokumen Target Jabatan (rekap final) untuk ditandatangani
    W->>Mi: Generate PDF, simpan (status: menunggu_ttd), catat sha256
    W->>NS: Kirim notifikasi ke Pimpinan (email/WA)
    Pi->>W: Review PDF → setujui & tanda tangani
    W->>W: Sisipkan halaman/stempel TTD + QR kode_verifikasi,<br/>tanda tangan digital (node-signpdf, sertifikat P12)
    W->>Mi: Simpan PDF bertanda tangan (dokumen-resmi/), catat signed_sha256
    W->>NS: Notifikasi admin: dokumen resmi terbit
    Note over Pi: Siapa pun dapat memindai QR →<br/>halaman publik /verify/[kode] menampilkan<br/>keaslian, penandatangan, waktu, dan hash dokumen
```

Poin penting:
- **Dua lapis keabsahan:** (1) tanda tangan digital kriptografis di dalam PDF (sertifikat X.509/P12 — terbaca "signed & valid" di Adobe Reader), (2) **QR verifikasi** menuju halaman publik `/verify/[kode]` yang mencocokkan hash dokumen — cara termudah bagi pihak luar memeriksa keaslian tanpa alat khusus.
- Persetujuan pimpinan di aplikasi memerlukan **re-autentikasi** (masukkan password/PIN lagi) agar aksi tanda tangan tidak bisa terjadi dari sesi yang ditinggal terbuka; semua tercatat di `audit_log`.
- Metode `bsre` disiapkan sebagai opsi integrasi **TTE resmi BSrE/Peruri** (standar instansi pemerintah) di masa depan — cukup implementasi adapter baru tanpa mengubah skema.
- Dokumen bertanda tangan bersifat **immutable**: file baru di bucket `dokumen-resmi/`, tidak menimpa file asli.

---

## 5. Modul Aplikasi (peta halaman Next.js)

| Modul | Route | Akses |
|---|---|---|
| Auth (login, ganti password) | `/login` | semua |
| Dashboard | `/dashboard` | per role |
| Panduan penggunaan | `/panduan` | semua |
| Manajemen kegiatan | `/kegiatan` | admin |
| Detail kegiatan — daftar Target Jabatan (tambah/edit) **(v2, ganti dari daftar peserta)** | `/kegiatan/[id]` | admin |
| Detail Target Jabatan — tab Ringkasan (info, Metode & Bobot, Kompetensi Simulasi, Kompetensi per Metode, peserta) **(baru, v2)** | `/kegiatan/[id]/jabatan/[jabatanId]` | admin |
| Nilai Indikator (skala nilai per kompetensi terpilih) | `/kegiatan/[id]/jabatan/[jabatanId]/nilai-indikator` | admin |
| Tambah/import data peserta Target Jabatan ini (kartu Peserta di tab Ringkasan, bukan route terpisah) | `/kegiatan/[id]/jabatan/[jabatanId]` | admin |
| Unduh template Excel import peserta | `/api/peserta/template` | admin |
| Manajemen asesor & plotting | `/kegiatan/[id]/jabatan/[jabatanId]/plotting` | admin |
| Input SJT | `/kegiatan/[id]/jabatan/[jabatanId]/sjt` | admin |
| Rekap & hasil | `/kegiatan/[id]/jabatan/[jabatanId]/rekap` | admin, pimpinan |
| Export laporan | `/kegiatan/[id]/jabatan/[jabatanId]/export` | admin |
| Tugas penilaian saya | `/penilaian` | asesor |
| Lembar penilaian | `/penilaian/[penugasanId]` | asesor ybs |
| Master data (kompetensi, metode) | `/master/*` | admin |
| Dokumen & pengajuan tanda tangan (satu dokumen per Target Jabatan) | `/kegiatan/[id]/jabatan/[jabatanId]/dokumen` | admin |
| Kotak tanda tangan (dokumen menunggu TTD) | `/tanda-tangan` | pimpinan |
| Verifikasi keaslian dokumen (publik, via QR) | `/verify/[kode]` | publik |
| Pengaturan tampilan (pilih tema UI) | `/pengaturan/tema` | admin |
| Pengaturan notifikasi (SMTP & WhatsApp) | `/pengaturan/notifikasi` | admin |
| Audit log | `/audit` | admin |

### Konfigurasi notifikasi (di `/pengaturan/notifikasi`, disimpan di `app_setting`)

- **SMTP:** host, port, user, password (terenkripsi), alamat pengirim, tombol "kirim email uji".
- **WhatsApp — pilih provider:**
  - `wwebjs` (non-official): gratis, login dengan **scan QR** langsung dari halaman pengaturan (QR session ditampilkan real-time), status koneksi terpantau; risiko: tidak resmi, nomor bisa diblokir Meta — cocok untuk internal/volume kecil.
  - `official` (WhatsApp Business Cloud API): isi token Meta, phone number ID, dan template terdaftar; stabil dan resmi — cocok untuk produksi.
- Perpindahan provider cukup ganti pilihan; Notif Service membaca konfigurasi dari `app_setting` (via cache Redis) tanpa restart.

---

## 6. Sistem Tema UI (dipilih Admin)

Aplikasi menyediakan **katalog tema** — admin memilih tema aktif di `/pengaturan/tema` (dengan preview langsung), dan tema itu berlaku untuk seluruh aplikasi.

### 6.1 Cara kerja teknis

- Semua komponen shadcn/ui mengacu ke **CSS variables** (`--background`, `--primary`, `--radius`, dst.), jadi tema = satu set nilai variabel + font. Ganti tema tidak mengubah komponen sama sekali.
- Tiap tema didefinisikan sebagai kelas/atribut di CSS global (mis. `[data-theme="industrial"]`), mencakup mode terang & gelap.
- Pilihan tema disimpan di tabel `app_setting` (key `ui_theme`), di-cache di Redis, dan di-render server-side (atribut `data-theme` di `<html>`) agar tidak flash saat load.
- Mode terang/gelap tetap preferensi per pengguna (next-themes); tema warna dipilih admin untuk seluruh instansi.

```sql
CREATE TABLE app_setting (
    key        text PRIMARY KEY,        -- 'ui_theme', dsb.
    value      jsonb NOT NULL,
    updated_by uuid REFERENCES users(id),
    updated_at timestamptz NOT NULL DEFAULT now()
);
```

### 6.2 Katalog tema

| Tema | Karakter | Ciri visual |
|---|---|---|
| **Government Clean** (default) | Resmi, terpercaya | Putih + aksen biru profesional, kartu ber-border tipis, khas aplikasi ASN modern |
| **Minimal SaaS** | Modern, netral | Zinc/slate khas shadcn, banyak whitespace, satu warna aksen |
| **Neo-Brutalist** | Unik, kokoh | Border hitam tebal, hard shadow offset, sudut tegas, aksen kuning/oranye berani |
| **Industrial Steel** | Presisi, industrial | Abu baja/graphite + safety-orange, label kapital, angka monospace, garis tajam |
| **Swiss Grid** | Tegas, timeless | Grid ketat, tipografi besar, hitam-putih + satu aksen, minim ornamen |
| **Carbon Engineering** | Teknis, command center | Dark charcoal, sudut 90° (radius 0), aksen biru elektrik, data monospace |
| **Kuning Formal** | Institusional | Kuning-emas & abu gelap di header, tombol utama, dan grafik — nuansa identitas lembaga generik |
| **Soft Neumorphic** | Lembut, tenang | Permukaan pastel, bayangan halus, sudut membulat besar — ramah untuk sesi input panjang |

Katalog bisa ditambah tanpa migrasi database — cukup menambah definisi CSS variables + entri di daftar tema.

---

## 7. Deployment & Daftar Port

```
docker-compose:
  nginx          → reverse proxy semua trafik masuk
  app            → Next.js (standalone build)
  worker         → BullMQ (export, sign PDF, import) — codebase sama dgn app, entrypoint beda
  notif-service  → Express.js REST API (SMTP + WhatsApp), termasuk sesi wwebjs (volume persisten utk session WA)
  postgres       → volume persisten + backup harian (pg_dump)
  redis          → appendonly yes
  minio          → volume persisten, bucket: imports, exports, dokumen-resmi
```

### Daftar port

| Layanan | Port | Ekspos | Keterangan |
|---|---|---|---|
| Nginx (HTTP) | **80** | Publik | Redirect ke 443 |
| Nginx (HTTPS) | **443** | Publik | Satu-satunya pintu masuk: `/` → app, `/storage/` → MinIO, `/api/notif/` → notif-service (khusus IP internal/opsional) |
| Next.js app | **3000** | Internal | Di belakang Nginx |
| Notif Service (Express) | **4000** | Internal | REST API: `POST /send/email`, `POST /send/whatsapp`, `GET /wa/qr`, `GET /wa/status` — wajib PASETO service token |
| MinIO API (S3) | **9000** | Internal | Diakses app/worker; file publik hanya via presigned URL yang diproksi Nginx |
| MinIO Console | **9001** | Internal (opsional) | Dashboard admin MinIO, jangan diekspos publik |
| PostgreSQL | **5432** | Internal | Hanya jaringan docker |
| Redis | **6379** | Internal | Hanya jaringan docker |
| Worker BullMQ | — | — | Tidak membuka port (consumer queue) |

> Prinsip: hanya **80/443** yang terbuka ke internet; layanan lain berkomunikasi lewat jaringan internal docker-compose. Antar-layanan tetap saling autentikasi dengan **PASETO service token** (defense in depth).

### Keamanan

- Password: argon2id; token: **PASETO v4** (access token `v4.local` umur pendek + refresh session di Redis, service token antar-layanan).
- Rate-limit login & endpoint verifikasi di Nginx + Redis; RBAC di middleware Next.js.
- File di MinIO privat semua — akses hanya presigned URL berumur pendek (mis. 10 menit).
- Tanda tangan dokumen memerlukan re-autentikasi pimpinan; hash SHA-256 dicatat untuk verifikasi publik.
- Audit log semua aksi tulis; HTTPS wajib; kredensial SMTP/WA tersimpan terenkripsi di `app_setting`.
- **Security headers** dua lapis: CSP tanpa origin eksternal, `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, HSTS di Next.js (`next.config.ts`) + lapis kedua di nginx (`server_tokens off`); middleware `src/proxy.ts` menjadi gerbang auth/RBAC semua rute terproteksi.
- **Hierarki arsitektur ditegakkan otomatis** oleh ESLint (`no-restricted-imports` per lapis) — pelanggaran arah dependensi gagal lint/CI.

---

## 8. Dokumentasi & Manajemen Perubahan

### 8.1 Pendekatan: docs-as-code

Semua dokumen ditulis **Markdown di dalam repo** (`docs/`), ikut ter-versi di git bersama kode — dokumen tidak pernah "tertinggal" dari aplikasi karena perubahan kode dan perubahan dokumen ada dalam satu commit/PR. Untuk penyerahan resmi ke instansi, Markdown di-export ke **PDF/Word** (pandoc) dan slide via **Marp** (Markdown → PPTX/PDF).

```
docs/
├── srs/                  # Software Requirements Specification
│   ├── 01-pendahuluan.md
│   ├── 02-deskripsi-umum.md
│   ├── 03-kebutuhan-fungsional.md    # FR-xxx per modul
│   ├── 04-kebutuhan-nonfungsional.md # NFR-xxx (kinerja, keamanan, dll.)
│   └── 05-lampiran.md                # ERD, use case, mockup
├── dev-guide/
│   ├── arsitektur.md                 # diturunkan dari KONSEP-APLIKASI.md
│   ├── setup-lingkungan.md           # cara run lokal (docker compose up)
│   ├── struktur-kode.md              # konvensi folder, penamaan, pola
│   ├── database.md                   # ERD + penjelasan tabel + cara migrasi
│   ├── api-notif-service.md          # kontrak REST API microservice
│   └── deploy-runbook.md             # deploy, backup/restore, rotasi sertifikat TTD
├── user-guide/
│   ├── admin.md                      # per peran, langkah + screenshot
│   ├── asesor.md
│   ├── pimpinan.md
│   └── faq.md
├── uat/
│   ├── rencana-uji.md                # test case per FR (traceable)
│   └── berita-acara-uat.md           # template BA utk ditandatangani
├── presentasi/
│   └── paparan.md                    # slide Marp: latar belakang, alur, demo, manfaat
└── CHANGELOG.md                      # riwayat rilis (semver)
```

### 8.2 Isi tiap dokumen

| Dokumen | Standar/format | Isi utama | Sumber |
|---|---|---|---|
| **SRS** | ISO/IEC/IEEE 29148 (ringkas) | Tujuan, ruang lingkup, aktor, kebutuhan fungsional ber-ID (`FR-PN-01` = modul Penilaian butir 1), non-fungsional (`NFR-xx`), aturan bisnis (rumus JPM, ambang rekomendasi), use case + diagram | Bab 1 & 4 dokumen ini |
| **Dev Guide** | Markdown teknis | Arsitektur, setup lokal, skema DB, kontrak API, konvensi kode, runbook operasional | Bab 2, 3, 7 |
| **User Guide** | Per peran, bergambar | Langkah-langkah tiap fitur + screenshot asli aplikasi, FAQ; ditulis terakhir (setelah UI stabil) agar screenshot tidak basi | Bab 4 & 5 |
| **Dokumen UAT** | Test case ber-ID | Skenario uji per FR (traceability: tiap FR minimal 1 test case), form hasil, template berita acara | SRS |
| **Presentasi** | Marp | Latar belakang (dari Excel manual → aplikasi), alur bisnis, demo, manfaat, roadmap | Semua bab |

**Traceability** adalah kuncinya: setiap kebutuhan di SRS punya ID → test case UAT mengacu ID itu → perubahan (CR) juga mengacu ID itu. Auditor/instansi bisa menelusuri "fitur X diminta di mana, diuji di mana, berubah kapan".

### 8.3 Manajemen perubahan alur proses bisnis

Dua kategori perubahan, dengan jalur berbeda:

**A. Perubahan yang sudah diantisipasi desain — tanpa ubah kode** (cukup ubah data/konfigurasi oleh admin):

| Perubahan | Mekanisme |
|---|---|
| Jumlah Target Jabatan dalam satu kegiatan **(v2)** | baris `kegiatan_jabatan` — tambah/hapus tanpa migrasi |
| Bobot metode per Target Jabatan (mis. Wawancara 50% → 40%), dikunci maks 100% | `kegiatan_jabatan_metode.bobot` |
| Metode dipakai/tidak di suatu Target Jabatan | baris `kegiatan_jabatan_metode` |
| Kompetensi yang dicakup tiap metode (kamus master, nilai default) | `metode_kompetensi` |
| Kompetensi yang dipakai simulasi Target Jabatan tertentu (tak selalu 9) **(v2)** | `kegiatan_jabatan_kompetensi` |
| Kompetensi yang benar-benar dinilai tiap metode, khusus Target Jabatan tertentu (override per Target Jabatan) **(v2)** | `kegiatan_jabatan_metode_kompetensi` |
| Jumlah kompetensi dalam katalog master (tambah baru, nonaktifkan yang lama tanpa menghapus data historis) **(v2)** | `/master` — baris `kompetensi`, kolom `kompetensi.aktif` |
| Template Skala Nilai default utk Target Jabatan baru **(v2)** | `/master` — `skala_nilai_default`, `skala_nilai_default_opsi` |
| Ambang rekomendasi (80%/68%) | `app_setting` (`ambang_rekomendasi`), dibaca saat kalkulasi |
| Kriteria skala nilai & skor tiap kompetensi | `kegiatan_skala_nilai`, `kegiatan_skala_nilai_opsi` (scope Target Jabatan) |
| Level standar tiap kompetensi (independen, bisa beda per kompetensi) | `kegiatan_jabatan_kompetensi.level_standar` — `kegiatan_jabatan.level_standar` cuma nilai awal saat kompetensi baru ditambahkan |
| Provider WA, SMTP, tema UI | `app_setting` |

Prinsip pengaman: **hasil batch lama tidak pernah berubah** — `hasil_peserta` adalah snapshot saat finalisasi, jadi perubahan aturan hanya berlaku untuk kegiatan berikutnya.

**B. Perubahan struktural — perlu ubah kode** (mis. tambah metode penilaian baru, tambah tahap verifikasi, ubah alur persetujuan):

```mermaid
flowchart LR
    A[Change Request<br/>diajukan instansi/pengguna] --> B[Analisis dampak<br/>FR terdampak, tabel, modul, dokumen]
    B --> C[Update SRS<br/>revisi FR + naikkan versi dokumen]
    C --> D[Implementasi<br/>kode + migrasi Prisma]
    D --> E[UAT ulang<br/>test case FR terdampak]
    E --> F[Rilis semver + CHANGELOG<br/>update user guide & dev guide]
```

Aturan mainnya:
1. Setiap perubahan dicatat sebagai **Change Request (CR)** ber-nomor (cukup GitHub Issue / tabel di `docs/cr/`): siapa meminta, alasan, FR mana yang terdampak.
2. **SRS diubah dulu, kode menyusul** — SRS punya nomor versi + tabel riwayat revisi di halaman depannya, sehingga selalu jelas aplikasi versi X mengimplementasikan SRS versi Y.
3. Perubahan skema DB selalu lewat **migrasi Prisma** (tidak pernah ubah manual) — riwayat migrasi = riwayat evolusi struktur data.
4. Rilis memakai **semantic versioning**: perubahan alur bisnis = minor/major, perbaikan bug = patch; semua tercatat di `CHANGELOG.md` yang bisa dilampirkan ke instansi sebagai laporan pemeliharaan.
5. Karena docs-as-code, satu PR perubahan alur berisi sekaligus: kode + migrasi + revisi SRS + revisi user guide → tidak ada dokumen yatim.
