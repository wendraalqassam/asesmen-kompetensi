# Deploy & Runbook

Panduan operasional lengkap untuk deploy Seleksi JPT ke **server Linux sungguhan** (Ubuntu/Debian, dsb.) via SSH,
memakai `install.sh` di root repo. Semua perintah di bawah dijalankan **di server**, bukan di laptop/PC lokal.

> Bukan didesain untuk WSL atau Docker Desktop Windows — kalau mau coba-coba lokal di Windows, itu di luar cakupan
> dokumen ini.

---

## 1. Prasyarat server

| Kebutuhan | Detail |
|---|---|
| OS | Linux apa pun yang didukung Docker resmi (Ubuntu 22.04/24.04 direkomendasikan) |
| Akses | SSH dengan user yang punya `sudo`, atau root |
| Docker | Docker Engine + plugin Compose v2 (perintah `docker compose`, bukan `docker-compose` lama) |
| Jaringan keluar | Akses ke `registry-1.docker.io` (pull image) dan `registry.npmjs.org` (generate kunci PASETO) |
| Port publik | 80 & 443 saja yang perlu terbuka ke internet (lihat KONSEP-APLIKASI.md bab 7) |
| Domain (opsional) | DNS A record ke IP server kalau mau pakai domain (bukan `http://localhost`) |

### Install Docker (kalau belum ada)

```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
# WAJIB: logout lalu login SSH lagi supaya keanggotaan grup 'docker' aktif
```

Verifikasi:

```bash
docker --version
docker compose version
docker info      # harus tidak error
```

`install.sh` sendiri mengecek ketiga hal ini di setiap menu dan memberi instruksi kalau ada yang kurang — tidak perlu dihafal, cukup jalankan.

---

## 2. Deploy pertama kali

```bash
git clone <url-repo-anda> jpt
cd jpt
./install.sh
```

Di menu yang muncul, jalankan berurutan:

### Langkah 1 — Menu `1) Setup awal`

Mengisi `.env` dari `.env.example`, lalu men-generate otomatis (lewat container, host tidak perlu Node.js):

- `PASETO_LOCAL_KEY` — kunci enkripsi token sesi
- `PASETO_SERVICE_SECRET_KEY` / `PASETO_SERVICE_PUBLIC_KEY` — keypair token antar-layanan
- `TTD_CERT_PASSPHRASE` — passphrase sertifikat tanda tangan digital

Lalu **script akan bertanya interaktif**:

1. Password Postgres/MinIO — kalau masih nilai contoh, ditawarkan generate acak (disarankan **Ya** utk produksi).
2. **Akun Super Admin** — email + password. Ini **satu-satunya cara** akun super_admin dibuat (tidak ada form-nya di UI). Kosongkan kalau mau dibuat belakangan (edit `.env` lalu jalankan menu 4).
3. Port host (default 80/443/5432/6379/9000/9001) — ganti kalau bentrok dengan service lain di server ini.
4. `APP_URL` — domain publik, mis. `https://seleksi.instansi.go.id`. Kosongkan untuk `http://localhost` (dev/uji coba saja).

**PENTING:** di akhir langkah ini script menampilkan ringkasan nilai yang baru dibuat (termasuk password super admin kalau digenerate acak). **Catat sekarang** — tidak ditampilkan ulang otomatis. Simpan di password manager, bukan di catatan biasa.

### Langkah 2 — Menu `2) Build & jalankan`

Build image, generate sertifikat (TTD + TLS nginx self-signed kalau belum ada), nyalakan semua container, migrasi skema database, seed data master + akun super admin. Tunggu sampai selesai (~2–5 menit tergantung koneksi, lebih lama di percobaan pertama karena unduh image).

Setelah selesai, cek dengan **menu `11) Cek kesehatan`** — harus semua `OK`/`siap`/`sehat`. Buka `APP_URL` Anda di browser, login pakai akun super admin dari langkah 1.

### Kalau pakai domain + sertifikat TLS resmi

Default-nya self-signed (browser akan tandai "tidak tepercaya"). Untuk sertifikat resmi (Let's Encrypt/certbot atau CA instansi):

1. Timpa langsung `certs/nginx/fullchain.pem` dan `certs/nginx/privkey.pem` dengan milik Anda (format & nama file harus sama).
2. Restart lewat **menu `7) Restart semua service`**.

Tidak perlu edit konfigurasi nginx sama sekali — dia selalu baca dari path yang sama.

---

## 3. Operasional harian

| Kebutuhan | Menu |
|---|---|
| Lihat status semua container | `5` |
| Lihat log (semua atau satu service) | `6` |
| Restart semua service (mis. setelah ganti .env) | `7` |
| Stop sementara (data tetap ada) | `8` |
| Cek kesehatan end-to-end (nginx→app, DB, Redis, MinIO) | `11` |

### Update ke versi baru (git pull + rebuild)

```bash
cd jpt
git pull
./install.sh
```

Lalu pilih **menu `2) Build & jalankan`** lagi — aman dijalankan berulang (idempotent): build ulang image, migrasi skema baru kalau ada (`prisma migrate deploy` cuma menerapkan migrasi yang belum pernah dijalankan), container yang sudah jalan otomatis di-recreate kalau image-nya berubah.

> **Sebelum update produksi: backup dulu (bab 4).** Migrasi skema database tidak selalu bisa di-*rollback*.

---

## 4. Backup & Restore

### Kenapa ini penting

Sejak `docker-compose.yml` memakai **bind mount** (`./data/postgres`, `./data/redis`, `./data/minio` — folder biasa di disk server, bukan Docker named volume), semua data hidup di dalam folder repo ini. Ini memudahkan backup (tinggal `tar`/`rsync` folder biasa) tapi juga berarti **kalau disk server ini rusak/hilang, semuanya hilang sekaligus** kalau backup tidak pernah disalin ke tempat lain.

### Backup lengkap (menu `9`)

Satu perintah, satu file `backups/jpt_backup_<tanggal_jam>.tar.gz` berisi:

| Bagian | Sumber | Kenapa perlu |
|---|---|---|
| `database.sql.gz` | `pg_dump` live dari container postgres | Data inti: kegiatan, peserta, penilaian, hasil |
| `minio-data.tar.gz` | `./data/minio` | File upload: excel import, dokumen resmi, lampiran |
| `certs.tar.gz` | `./certs` | Sertifikat TTD (p12) + TLS nginx |
| `env.backup` | `.env` | **Kunci PASETO, password DB/MinIO** — tanpa ini, backup lain TIDAK BISA dipulihkan sepenuhnya |

Jalankan:

```bash
./install.sh
# pilih menu 9
```

**Setelah backup dibuat, SALIN keluar server ini** (disk yang sama = bukan backup sungguhan):

```bash
# contoh: salin ke komputer lain via scp
scp user@server:/path/ke/jpt/backups/jpt_backup_*.tar.gz ./backup-lokal/

# atau rsync berkala (cocok utk cron)
rsync -avz user@server:/path/ke/jpt/backups/ ./backup-lokal/
```

### Jadwalkan backup otomatis (cron)

Di server, tambahkan (backup harian jam 02:00, sesuaikan path):

```bash
crontab -e
```

```cron
0 2 * * * cd /path/ke/jpt && bash -c 'source install.sh && backup_semua' >> /var/log/jpt-backup.log 2>&1
```

Catatan: `source install.sh` memuat semua fungsi di dalamnya TANPA menjalankan menu interaktif (`main` hanya jalan otomatis kalau script dieksekusi langsung, bukan di-source) — jadi `backup_semua` bisa dipanggil langsung, murni non-interaktif, aman utk cron.

**Kombinasikan dengan penyalinan otomatis ke luar server** (mis. `rsync` ke server backup lain, atau `rclone` ke object storage) — cron di atas saja tidak cukup kalau backup-nya cuma numpuk di disk yang sama.

### Restore (menu `10`)

```bash
./install.sh
# pilih menu 10, pilih file backup dari daftar, ketik HAPUS utk konfirmasi
```

Yang terjadi otomatis:
1. Database ditimpa dari `database.sql.gz`.
2. Container `minio` dihentikan sebentar, `./data/minio` ditimpa dari `minio-data.tar.gz`, lalu dinyalakan lagi.
3. `./certs` ditimpa dari `certs.tar.gz` (restart nginx/app manual sesudahnya lewat menu 7 kalau perlu).
4. `.env` dari backup **TIDAK otomatis menimpa** `.env` yang aktif (supaya tidak diam-diam mengganti kredensial produksi) — disalin ke `backups/env.dari_backup_<tanggal>` untuk dibandingkan manual (`diff .env backups/env.dari_backup_...`) kalau memang perlu dipakai (mis. pemulihan total di server baru).

### Skenario: server lama rusak total, pulihkan di server baru

1. Siapkan server baru, install Docker (bab 1).
2. `git clone` repo ke server baru.
3. Salin **file backup terakhir** (dari tempat penyimpanan luar server, bab 4) ke `backups/` di server baru.
4. **Jangan** jalankan menu 1/2 dulu — `.env` belum ada, dan kita mau pulihkan yang lama.
5. Salin `.env` dari dalam arsip backup secara manual dulu (lihat langkah restore di atas, bagian `.env` — ekstrak arsipnya: `tar -xzf backups/jpt_backup_....tar.gz -C /tmp/restore` lalu `cp /tmp/restore/env.backup .env`).
6. `./install.sh` → menu `2) Build & jalankan` (ini akan build image + nyalakan container + coba migrate/seed — migrate akan no-op kalau skema sudah sesuai versi backup, seed idempotent).
7. `./install.sh` → menu `10) Restore dari backup lengkap` — pilih file backup yang sama, untuk memulihkan isi database & MinIO (langkah 6 hanya menyiapkan container kosong).
8. Menu `11) Cek kesehatan` untuk verifikasi.

---

## 5. Rotasi sertifikat & kunci

### Sertifikat tanda tangan digital (TTD, `certs/ttd-dev.p12`)

Self-signed dev secara default. Untuk sertifikat resmi (mis. BSrE/Peruri):
1. Ganti file `certs/ttd-dev.p12` dengan sertifikat resmi Anda (nama file harus sama, atau sesuaikan path di `notif-service`/`src/features/dokumen/service.ts`).
2. Update `TTD_CERT_PASSPHRASE` di `.env` sesuai passphrase sertifikat baru.
3. Restart (menu 7).

Dokumen yang **sudah** ditandatangani tidak terpengaruh (hash SHA-256-nya tetap valid utk verifikasi) — ini hanya memengaruhi penandatanganan dokumen baru ke depannya.

### Sertifikat TLS nginx

Menu `13) Generate ulang sertifikat SSL nginx` (self-signed baru), atau timpa manual dengan sertifikat resmi (lihat bab 2, "Kalau pakai domain + sertifikat TLS resmi").

### Kunci PASETO (`PASETO_LOCAL_KEY`, `PASETO_SERVICE_SECRET_KEY`/`PUBLIC_KEY`)

**Hati-hati:** mengganti kunci ini akan membuat SEMUA sesi login yang aktif langsung tidak valid (logout paksa semua pengguna). Tidak ada prosedur rotasi otomatis di `install.sh` (disengaja — ini operasi berisiko tinggi). Kalau memang perlu:
1. Backup dulu (bab 4).
2. Edit `.env` manual, isi nilai baru (generate: `docker run --rm node:24-alpine node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` utk `PASETO_LOCAL_KEY`; `docker run --rm node:24-alpine sh -c "npm install -g paseto --silent && node -e \"require('paseto').V4.generateKey('public',{format:'paserk'}).then(k=>console.log(k))\""` utk keypair service).
3. Restart (menu 7).

---

## 6. Troubleshooting

| Gejala | Kemungkinan penyebab & solusi |
|---|---|
| `install.sh: line X: $'\r': command not found` | File ke-checkout dengan CRLF (biasanya kalau repo pernah di-clone/edit di Windows dengan `core.autocrlf=true`). Repo ini sudah punya `.gitattributes` yang memaksa LF utk `*.sh` — kalau tetap terjadi, jalankan `sed -i 's/\r$//' install.sh` lalu lapor supaya `.gitattributes`-nya dicek ulang. |
| `docker: command not found` / `docker compose` tidak dikenali | Lihat bab 1 (install Docker). |
| `Docker daemon tidak bisa diakses` | `sudo systemctl status docker` (servicenya jalan?), atau user belum di grup `docker` (perlu logout/login SSH ulang setelah `usermod -aG docker`). |
| Pull image macet lama tanpa progress | Biasanya jaringan/firewall/DNS. `install.sh` sudah pre-flight check ini otomatis di menu 1 — baca pesan errornya, biasanya sudah cukup jelas arah perbaikannya. |
| Generate kunci PASETO service gagal, log menyebut `Tracker "idealTree" already exists` | Bug npm 11 yang terjadi kalau `npm install` dijalankan tanpa `package.json` di direktori kerja — sudah diperbaiki di `install.sh` (dibuatkan `package.json` kosong dulu sebelum install). Kalau tetap muncul, kemungkinan `install.sh` yang dipakai versi lama — `git pull` dulu. |
| Port bentrok (`address already in use`) | Ganti port host lewat menu 1 (bagian "Konfigurasi port host"), atau cari & hentikan proses lain yang memakai port itu (`sudo ss -tlnp \| grep :PORT`). |
| Habis migrasi skema, app error field/tabel tidak ditemukan | Jalankan menu `3) Migrasi database` manual, cek log-nya. Kalau masih gagal, cek `docker compose logs tooling` untuk detail error Prisma. |
| Nginx tidak mau start, log bilang sertifikat tidak ditemukan | `certs/nginx/fullchain.pem`/`privkey.pem` belum ada — jalankan menu `13`. |

---

## 7. Referensi cepat semua menu `install.sh`

| # | Menu | Kapan dipakai |
|---|---|---|
| 1 | Setup awal | Sekali di awal, atau setelah reset total |
| 2 | Build & jalankan | Deploy pertama & tiap kali update kode |
| 3 | Migrasi database | Jarang dipakai manual — menu 2 sudah menjalankannya |
| 4 | Seed data master + super admin | Jarang dipakai manual — menu 2 sudah menjalankannya; idempotent, aman diulang (mis. utk rotasi password super admin lewat `.env`) |
| 5 | Status container | Cek cepat apa saja yang jalan |
| 6 | Lihat log | Debug masalah |
| 7 | Restart semua service | Setelah ganti `.env`/sertifikat |
| 8 | Stop semua service | Maintenance sementara, data tetap ada |
| 9 | Backup lengkap | Rutin (jadwalkan via cron, bab 4) |
| 10 | Restore dari backup lengkap | Pemulihan bencana / pindah server |
| 11 | Cek kesehatan | Verifikasi setelah deploy/restart |
| 12 | Reset total (DESTRUKTIF) | Mulai dari nol — backup dulu! |
| 13 | Generate ulang sertifikat SSL nginx | Sertifikat self-signed kedaluwarsa/hilang |
