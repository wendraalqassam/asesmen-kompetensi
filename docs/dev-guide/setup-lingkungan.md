# Setup Lingkungan Pengembangan

## Prasyarat

- Node.js ≥ 24, npm ≥ 11
- PostgreSQL, Redis, MinIO — via **Docker Desktop lokal**, atau instance **remote** yang sudah
  disediakan (mis. diakses lewat Tailscale). `.env` menentukan mana yang dipakai; tidak ada
  perbedaan kode antara keduanya, hanya nilai `DATABASE_URL`/`REDIS_URL`/`MINIO_*`.

## Langkah

```bash
# 1. Install dependensi (app + microservice)
npm install
cd notif-service && npm install && cd ..

# 2. Salin env lalu isi nilainya
cp .env.example .env
cp notif-service/.env.example notif-service/.env

# 3. Generate kunci PASETO_LOCAL_KEY (simetris, boleh acak)
node -e "console.log('PASETO_LOCAL_KEY=' + require('crypto').randomBytes(32).toString('hex'))"

# 4. Generate keypair PASETO_SERVICE_SECRET_KEY / PASETO_SERVICE_PUBLIC_KEY — HARUS
#    pasangan Ed25519 yang sah, bukan byte acak (V4.sign akan menolak byte acak):
node -e "require('paseto').V4.generateKey('public',{format:'paserk'}).then(k=>console.log(k))"
#    -> salin field "secretKey" (k4.secret...) ke jpt-app/.env  (PASETO_SERVICE_SECRET_KEY)
#    -> salin field "publicKey" (k4.public...) ke notif-service/.env (PASETO_SERVICE_PUBLIC_KEY)

# 5a. Infra LOKAL via Docker (skip langkah ini kalau pakai instance remote):
docker compose up -d postgres redis minio

# 5b. Infra REMOTE: cukup arahkan DATABASE_URL/REDIS_URL/MINIO_* di .env ke host tsb.
#     MINIO_BUCKET harus sudah ada di instance MinIO tujuan (dibuat manual sekali).

# 6. Isi SUPER_ADMIN_EMAIL/SUPER_ADMIN_PASSWORD di .env — wajib diisi SEBELUM seed
#    supaya ada akun buat login pertama kali (super_admin tidak bisa dibuat lewat UI,
#    hanya lewat bootstrap ini; ganti password lewat .env + jalankan ulang db:seed).

# 7. Migrasi + seed data master (9 kompetensi, 5 metode) + bootstrap akun super_admin
npm run db:migrate
npm run db:seed

# 8. Jalankan
npm run dev                        # Next.js -> http://localhost:3100
cd notif-service && npm run dev    # notif-service -> http://localhost:4000
```

## Kebijakan keamanan dependensi

Setiap penambahan paket **wajib** diikuti `npm audit` dengan hasil **0 vulnerabilities**.
Vulnerability transitif ditangani lewat `overrides` di package.json (lihat contoh
`@hono/node-server` dan `postcss`), bukan dibiarkan.

## Kesalahan umum

- **`invalid key provided` saat notif-service memverifikasi service token**: `PASETO_SERVICE_SECRET_KEY`
  bukan pasangan Ed25519 yang sah (mis. hasil `randomBytes` biasa). Generate ulang dengan
  `V4.generateKey` seperti langkah 4 di atas — kunci PASERK (`k4.secret...`/`k4.public...`)
  memvalidasi diri sendiri lewat prefiksnya.
