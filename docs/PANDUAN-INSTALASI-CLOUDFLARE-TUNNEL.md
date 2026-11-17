# Panduan Instalasi Aplikasi Seleksi JPT (v1.0.0) di Laptop Baru dengan Cloudflare Tunnel

Panduan langkah demi langkah untuk menginstal dan menjalankan aplikasi **Penilaian Kompetensi (Assessment Center)** pada laptop lain (macOS / Linux / Windows WSL2) menggunakan domain **`https://asesmen-penilaian.arindra.online`** melalui **Cloudflare Tunnel (`cloudflared`)**.

---

## 1. Prasyarat di Laptop Baru

Pastikan hanya **3 aplikasi** berikut sudah terpasang di laptop tujuan:
1. **Git** (`git --version`)
2. **Docker Desktop** (macOS/Windows) atau **Docker Engine + Compose plugin** (Linux) — pastikan Docker sudah berjalan (*running*).
3. **Cloudflared** (Cloudflare Tunnel client)
   - **macOS (Homebrew):**
     ```bash
     brew install cloudflared
     ```
   - **Ubuntu/Debian:**
     ```bash
     curl -L --output cloudflared.deb https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb
     sudo dpkg -i cloudflared.deb
     ```

*(Catatan: Anda **tidak** wajib menginstal Node.js, PostgreSQL, Redis, atau MinIO secara manual di laptop baru karena semuanya sudah berjalan otomatis di dalam container Docker melalui `./install.sh`).*

---

## 2. Clone Repository Aplikasi

Buka Terminal di laptop baru, lalu jalankan:

```bash
git clone https://github.com/wendraalqassam/asesmen-kompetensi.git
cd asesmen-kompetensi
chmod +x install.sh
```

---

## 3. Setup Awal & Konfigurasi `.env`

Jalankan installer untuk membuat file `.env`, kunci enkripsi PASETO, dan akun Super Admin:

```bash
./install.sh --setup
```

Saat muncul pertanyaan di terminal, isi seperti berikut:
1. **Generate nilai acak yang kuat untuk `POSTGRES_PASSWORD` & `MINIO_ROOT_PASSWORD`?**
   - Tekan **Enter** (`Y`) atau isi sesuai keinginan.
2. **Email Super Admin:**
   - Masukkan email login utama, misalnya: `superadmin@jpt.local` (atau email Anda).
3. **Password Super Admin:**
   - Ketik password yang mudah Anda ingat (atau tekan **Enter** untuk auto-generate lalu catat password-nya).
4. **Nama Super Admin:**
   - Tekan **Enter** (`Super Admin`).
5. **Konfigurasi Port Host:**
   - Tekan **Enter** pada semua pilihan untuk memakai nilai default:
     - `HTTP_PORT` = `80`
     - `HTTPS_PORT` = `443`
     - `APP_PORT` = `3100`
     - `POSTGRES_PORT` = `5432`
     - `REDIS_PORT` = `6379`
     - `MINIO_API_PORT` = `9000`
     - `MINIO_CONSOLE_PORT` = `9001`
6. **`APP_URL` (Domain Publik):**
   - Ketik persis:
     ```text
     https://asesmen-penilaian.arindra.online
     ```

---

## 4. Build & Jalankan Seluruh Container Docker

Masih di folder `asesmen-kompetensi`, jalankan satu perintah ini:

```bash
./install.sh --deploy
```

Perintah ini akan secara otomatis:
1. Mem-*build* image `app` (Next.js Production v1.0.0), `notif-service`, dan `tooling`.
2. Membuat sertifikat tanda tangan digital (`certs/ttd-dev.p12`) dan SSL lokal (`certs/nginx/`).
3. Menyalakan seluruh 6 container (`app`, `nginx`, `notif-service`, `postgres`, `redis`, `minio`) dengan `restart: always`.
4. Membuat bucket MinIO `jpt-seleksi`.
5. Menjalankan migrasi tabel database (`prisma migrate deploy`).
6. Mengisi **Master Data** (9 Kompetensi, Kamus Level 1–5, 7 Metode, Bobot Default, Skala Nilai Default) serta membuat akun **Super Admin**.

Cek apakah semua container sudah sehat dengan:
```bash
./install.sh --status
```
Pastikan aplikasi sudah merespons di lokal: `http://localhost:3100` atau `http://localhost`.

---

## 5. Hubungkan ke `https://asesmen-penilaian.arindra.online` via Cloudflare Tunnel

Ada **2 cara** mengatur Cloudflare Tunnel (pilih **Opsi A** yang paling mudah lewat Dashboard Web Cloudflare, atau **Opsi B** lewat CLI):

### Opsi A — Via Cloudflare Zero Trust Dashboard (Paling Mudah & Direkomendasikan)

1. Buka **[Cloudflare Zero Trust Dashboard](https://one.dash.cloudflare.com/)** → pilih menu **Networks** → **Tunnels**.
2. Klik **Create a tunnel** → pilih **Cloudflared** → beri nama misalnya `laptop-asesmen-penilaian` → klik **Save tunnel**.
3. Di bagian **Install and run a connector**, pilih OS laptop baru Anda (macOS / Linux / Windows), lalu salin dan jalankan perintah instalasi service yang diberikan Cloudflare (contohnya):
   ```bash
   sudo cloudflared service install <TOKEN_DARI_CLOUDFLARE>
   ```
4. Klik **Next** ke tab **Public Hostname**, lalu isi:
   - **Subdomain:** `asesmen-penilaian`
   - **Domain:** `arindra.online`
   - **Path:** *(kosongkan)*
   - **Service Type:** `HTTP`
   - **URL:** `localhost:3100` *(atau `localhost:80` jika ingin melewati container Nginx)*
5. Klik **Save hostname**.
6. Selesai! Sekarang buka **`https://asesmen-penilaian.arindra.online`** dari browser mana saja.

---

### Opsi B — Via CLI `cloudflared` di Terminal

Jika Anda mengatur tunnel langsung dari terminal laptop baru:

1. **Login ke akun Cloudflare:**
   ```bash
   cloudflared tunnel login
   ```
   *(Pilih domain `arindra.online` di browser yang terbuka).*

2. **Buat tunnel baru:**
   ```bash
   cloudflared tunnel create asesmen-penilaian
   ```
   *(Catat `<TUNNEL_ID>` yang muncul).*

3. **Arahkan DNS `asesmen-penilaian.arindra.online` ke tunnel tersebut:**
   ```bash
   cloudflared tunnel route dns asesmen-penilaian asesmen-penilaian.arindra.online
   ```

4. **Buat file konfigurasi `~/.cloudflared/config.yml`:**
   ```yaml
   tunnel: <TUNNEL_ID>
   credentials-file: /Users/<username>/.cloudflared/<TUNNEL_ID>.json

   ingress:
     - hostname: asesmen-penilaian.arindra.online
       service: http://localhost:3100
     - service: http_status:404
   ```

5. **Jalankan tunnel (atau pasang sebagai background service):**
   ```bash
   # Jalankan langsung:
   cloudflared tunnel run asesmen-penilaian

   # Atau pasang sebagai service otomatis saat laptop menyala:
   sudo cloudflared service install
   ```

---

## 6. Perintah Harian di Laptop Baru

Setelah terinstal, Anda **tidak perlu** menjalankan `npm run` sama sekali. Cukup gunakan Docker Desktop (klik tombol **Start/Stop**) atau perintah berikut di folder proyek:

| Kebutuhan | Perintah |
|---|---|
| Menyalakan semua container | `./install.sh --start` |
| Menghentikan semua container | `./install.sh --stop` |
| Me-restart semua container | `./install.sh --restart` |
| Cek status & kesehatan sistem | `./install.sh --status` |
| Update kode terbaru dari GitHub | `git pull && ./install.sh --app` |
| Backup lengkap (DB + PDF MinIO + `.env`) | `./install.sh --backup` |
| Menu interaktif lengkap | `./install.sh` |
