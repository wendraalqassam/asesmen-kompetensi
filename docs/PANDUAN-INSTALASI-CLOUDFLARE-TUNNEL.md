# Panduan Instalasi Aplikasi Seleksi JPT (v1.0.0) di WSL Ubuntu 24.04 + Cloudflare Tunnel

Panduan langkah demi langkah untuk menginstal dan menjalankan aplikasi **Penilaian Kompetensi (Assessment Center)** pada **WSL2 Ubuntu 24.04** dengan domain **`https://asesmen-penilaian.arindra.online`** menggunakan **Cloudflare Tunnel (`cloudflared`)**.

---

## ⚠️ Aturan Penting untuk Pengguna WSL2 Ubuntu 24.04

> [!IMPORTANT]
> **Selalu simpan/clone proyek di dalam folder Linux WSL (`~` atau `/home/<user>`), JANGAN di `/mnt/c/...`!**
> Database PostgreSQL 17 menyimpan data di `./data/postgres`. Jika proyek ditaruh di `/mnt/c/...` (partisi NTFS Windows), PostgreSQL akan menolak berjalan karena izin kepemilikan file (`chmod 0700`) tidak didukung oleh NTFS.

---

## Langkah 1 — Persiapan Docker & Cloudflared di WSL Ubuntu 24.04

Buka terminal **Ubuntu 24.04 (WSL)**, lalu pastikan `git`, `docker`, dan `cloudflared` sudah siap:

### 1A. Pastikan `systemd` Aktif di WSL Ubuntu 24.04
Di Ubuntu 24.04 WSL, `systemd` biasanya sudah aktif secara bawaan. Cek dengan:
```bash
ps -p 1 -o comm=
```
Jika hasilnya `systemd`, lanjut ke langkah 1B.
*(Jika hasilnya `init`, aktifkan dengan menjalankan `sudo tee /etc/wsl.conf <<< $'[boot]\nsystemd=true'`, lalu di PowerShell Windows jalankan `wsl --shutdown` dan buka kembali terminal Ubuntu).*

### 1B. Pastikan Docker Aktif di WSL
Anda bisa memakai **salah satu** dari dua cara ini:
- **Jika memakai Docker Desktop di Windows:**
  Buka **Docker Desktop → Settings → Resources → WSL Integration**, aktifkan toggle **Ubuntu-24.04**, lalu klik **Apply & restart**.
- **Jika belum ada Docker sama sekali (Install Docker Engine langsung di dalam WSL Ubuntu 24.04):**
  ```bash
  curl -fsSL https://get.docker.com | sudo sh
  sudo usermod -aG docker $USER
  newgrp docker
  ```

Verifikasi Docker sudah jalan:
```bash
docker compose version
docker info
```

### 1C. Install `cloudflared` di Ubuntu 24.04
Jalankan perintah resmi Cloudflare berikut di terminal Ubuntu 24.04:
```bash
sudo mkdir -p --mode=0755 /usr/share/keyrings
curl -fsSL https://pkg.cloudflare.com/cloudflare-main.gpg | sudo tee /usr/share/keyrings/cloudflare-main.gpg >/dev/null
echo 'deb [signed-by=/usr/share/keyrings/cloudflare-main.gpg] https://pkg.cloudflare.com/cloudflared any main' | sudo tee /etc/apt/sources.list.d/cloudflared.list
sudo apt-get update && sudo apt-get install -y cloudflared
```

---

## Langkah 2 — Clone Repository di Home Linux WSL (`~`)

Di terminal Ubuntu 24.04, pastikan berada di direktori home Linux (`~`), lalu clone:

```bash
cd ~
git config --global core.autocrlf input
git clone https://github.com/wendraalqassam/asesmen-kompetensi.git
cd ~/asesmen-kompetensi
chmod +x install.sh
```

---

## Langkah 3 — Setup Awal (`.env`, Kunci Enkripsi & Akun Super Admin)

Jalankan perintah setup:
```bash
./install.sh --setup
```

Isi pertanyaan yang muncul di layar seperti berikut:
1. **Generate nilai acak yang kuat untuk `POSTGRES_PASSWORD` & `MINIO_ROOT_PASSWORD`?**
   - Tekan **Enter** (`Y`).
2. **Email super admin:**
   - Ketik email login Super Admin, misal: `superadmin@jpt.local` (atau email Anda).
3. **Password super admin:**
   - Ketik password yang Anda inginkan (atau tekan **Enter** untuk auto-generate lalu catat).
4. **Nama super admin:**
   - Tekan **Enter** (`Super Admin`).
5. **Konfigurasi Port Host:**
   - `HTTP_PORT [80]`: Ketik `8080` *(disarankan di Windows/WSL agar tidak bentrok dengan IIS/service Windows di port 80)* atau tekan **Enter**.
   - `HTTPS_PORT [443]`: Ketik `8443` *(agar tidak bentrok dengan port 443 Windows)* atau tekan **Enter**.
   - `APP_PORT [3100]`: Tekan **Enter** (`3100`).
   - `POSTGRES_PORT [5432]`: Tekan **Enter** (`5432`).
   - `REDIS_PORT [6379]`: Tekan **Enter** (`6379`).
   - `MINIO_API_PORT [9000]`: Tekan **Enter** (`9000`).
   - `MINIO_CONSOLE_PORT [9001]`: Tekan **Enter** (`9001`).
6. **`APP_URL` (domain publik):**
   - Ketik persis:
     ```text
     https://asesmen-penilaian.arindra.online
     ```

---

## Langkah 4 — Build & Jalankan Semua Container (`v1.0.0`)

Masih di `~/asesmen-kompetensi`, jalankan:
```bash
./install.sh --deploy
```

Tunggu hingga proses selesai. Perintah ini otomatis:
- Mem-*build* image `app` (Next.js Production v1.0.0), `notif-service`, dan `tooling`.
- Menyalakan 6 container (`app`, `nginx`, `notif-service`, `postgres`, `redis`, `minio`) dengan `restart: always`.
- Membuat bucket MinIO `jpt-seleksi`.
- Menjalankan migrasi tabel database (`prisma migrate deploy`).
- Mengisi **Master Data** (9 Kompetensi, Kamus Level 1–5, 7 Metode, Bobot Default, Skala Nilai Default) serta membuat akun **Super Admin**.

Cek status container dan tes respons lokal:
```bash
./install.sh --status
curl -I http://localhost:3100/login
```

---

## Langkah 5 — Hubungkan ke `https://asesmen-penilaian.arindra.online` via Cloudflare Tunnel

Pilih **Cara A (Dashboard Web)** atau **Cara B (CLI Terminal Ubuntu)**:

### Cara A — Via Cloudflare Zero Trust Dashboard (Paling Praktis)
1. Buka **[Cloudflare Zero Trust Dashboard](https://one.dash.cloudflare.com/)** → menu **Networks** → **Tunnels**.
2. Klik **Create a tunnel** → pilih **Cloudflared** → beri nama misal `wsl-asesmen-penilaian` → **Save tunnel**.
3. Pilih **Debian** → **64-bit**, lalu salin perintah instalasi service yang muncul dan jalankan di terminal Ubuntu 24.04:
   ```bash
   sudo cloudflared service install <TOKEN_DARI_CLOUDFLARE>
   ```
4. Klik **Next** ke bagian **Public Hostname**, lalu isi:
   - **Subdomain:** `asesmen-penilaian`
   - **Domain:** `arindra.online`
   - **Path:** *(kosongkan)*
   - **Service Type:** `HTTP`
   - **URL:** `localhost:3100`
5. Klik **Save hostname**.
6. Buka **`https://asesmen-penilaian.arindra.online`** di browser!

---

### Cara B — Via CLI `cloudflared` di Terminal WSL Ubuntu 24.04
1. **Login ke akun Cloudflare:**
   ```bash
   cloudflared tunnel login
   ```
   *(Salin URL yang muncul di terminal ke browser Windows Anda, lalu pilih domain `arindra.online`).*

2. **Buat tunnel baru:**
   ```bash
   cloudflared tunnel create asesmen-penilaian
   ```
   *(Catat `<TUNNEL_ID>` yang muncul, misal `a1b2c3d4-...`).*

3. **Daftarkan subdomain `asesmen-penilaian.arindra.online` ke DNS Cloudflare:**
   ```bash
   cloudflared tunnel route dns asesmen-penilaian asesmen-penilaian.arindra.online
   ```

4. **Buat file konfigurasi `~/.cloudflared/config.yml`:**
   ```bash
   mkdir -p ~/.cloudflared
   cat <<EOF > ~/.cloudflared/config.yml
   tunnel: <TUNNEL_ID>
   credentials-file: $HOME/.cloudflared/<TUNNEL_ID>.json

   ingress:
     - hostname: asesmen-penilaian.arindra.online
       service: http://localhost:3100
     - service: http_status:404
   EOF
   ```
   *(Ganti `<TUNNEL_ID>` dengan ID tunnel dari langkah ke-2).*

5. **Jalankan tunnel sebagai service otomatis di WSL Ubuntu 24.04:**
   ```bash
   sudo cloudflared --config ~/.cloudflared/config.yml service install
   sudo systemctl enable --now cloudflared
   sudo systemctl status cloudflared
   ```

---

## Langkah 6 — Pengelolaan Harian di WSL Ubuntu 24.04

Semua service sudah berjalan di dalam container Docker (`restart: always`):

| Kebutuhan | Perintah di `~/asesmen-kompetensi` |
|---|---|
| Menyalakan semua container | `./install.sh --start` |
| Menghentikan semua container | `./install.sh --stop` |
| Me-restart semua container | `./install.sh --restart` |
| Cek status container & kesehatan | `./install.sh --status` |
| Update kode terbaru dari GitHub | `git pull && ./install.sh --app` |
| Backup lengkap (DB + PDF MinIO + `.env`) | `./install.sh --backup` |
| Menu interaktif lengkap | `./install.sh` |
