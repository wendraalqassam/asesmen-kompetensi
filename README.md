# Aplikasi Penilaian Kompetensi — Assessment Center

Digitalisasi rekap penilaian kompetensi: kegiatan asesmen, penilaian per kompetensi oleh asesor, perhitungan JPM & rekomendasi otomatis, dokumen resmi bertanda tangan digital.

**Konsep lengkap:** [docs/KONSEP-APLIKASI.md](docs/KONSEP-APLIKASI.md) · **Setup dev:** [docs/dev-guide/setup-lingkungan.md](docs/dev-guide/setup-lingkungan.md) · **Struktur kode:** [docs/dev-guide/struktur-kode.md](docs/dev-guide/struktur-kode.md)

## Stack

Next.js 16 (App Router) · Prisma 7 + PostgreSQL · Redis (cache/session/queue) · MinIO (object storage) · Express 5 (notif-service: SMTP + WhatsApp) · PASETO v4 (token) · Nginx · shadcn/ui + Tailwind 4 (multi-tema)

## Menjalankan (ringkas)

```bash
npm install
cp .env.example .env            # isi PASETO_LOCAL_KEY, SUPER_ADMIN_EMAIL/PASSWORD, dkk.
docker compose up -d postgres redis minio
npm run db:migrate && npm run db:seed   # seed jg bootstrap akun super_admin dari .env
npm run dev                     # http://localhost:3100
```

Detail lengkap + notif-service: lihat [setup-lingkungan.md](docs/dev-guide/setup-lingkungan.md).

## Deploy ke Docker (produksi)

Host hanya perlu **Docker** terpasang — semua tugas yang butuh Node.js/npm (generate
kunci, migrasi, seed, sertifikat TTD) dijalankan lewat container oleh installer.

```bash
./install.sh
```

Menu interaktif: **Setup Awal** (buat `.env`, generate kunci PASETO, atur port host,
buat akun Super Admin) → **Build & Jalankan** (build image, generate sertifikat TLS
nginx self-signed, migrasi, seed, siap pakai — termasuk HTTPS di port 443).
Menu lain: status, log, restart/stop, backup/restore database, cek kesehatan,
generate ulang sertifikat SSL, dan reset total (destruktif, perlu konfirmasi
ketik `HAPUS`).

Sertifikat TLS default itu **self-signed** (browser akan menandainya "tidak
tepercaya") — ganti dengan sertifikat resmi (certbot/Let's Encrypt atau CA
instansi) dengan menimpa `certs/nginx/fullchain.pem` dan `privkey.pem`, lalu
restart nginx lewat installer.

## Peta repo

```
├── src/            # aplikasi Next.js (app → features → server → lib)
├── prisma/         # schema + migrasi + seed data master
├── notif-service/  # microservice Express: email SMTP + WhatsApp (wwebjs/official)
├── infra/nginx/    # konfigurasi reverse proxy
├── docs/           # KONSEP, SRS, dev-guide, user-guide, UAT, presentasi
├── install.sh      # installer & pengelola deployment Docker (menu interaktif)
└── docker-compose.yml
```

## Kebijakan keamanan dependensi

`npm audit` wajib **0 vulnerabilities** setelah setiap perubahan dependensi (transitif ditangani via `overrides`).
