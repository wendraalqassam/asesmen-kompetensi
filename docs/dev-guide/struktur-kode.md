# Struktur Kode & Konvensi

## Pola MVC

Struktur ini adalah MVC dengan penamaan konvensi Next.js:

| MVC | Lokasi | Contoh (modul auth) |
|---|---|---|
| **Model** | `prisma/schema.prisma`, `features/*/service.ts` + `queries.ts`, logika murni | `features/auth/service.ts` (verifikasi kredensial → token) |
| **View** | `src/app/**/page.tsx`, `features/*/components/`, `components/` | `features/auth/components/form-login.tsx` |
| **Controller** | Route handlers `src/app/api/**` (REST API) & Server Actions `features/*/actions.ts` | `src/app/api/auth/login/route.ts` |

Kapan REST API vs Server Action: **API** untuk auth, integrasi eksternal, dan
endpoint yang perlu dipanggil non-browser; **Server Action** untuk mutasi form
internal aplikasi. Keduanya sama-sama tipis: validasi (Zod) → panggil service →
bentuk response. Logika bisnis selalu di service/queries (Model), tidak pernah
di controller atau view.

## Hierarki folder (arah dependensi selalu ke bawah)

```
src/
├── app/         # LAPIS 1 — routing App Router; page/layout tipis, tanpa logika bisnis
├── features/    # LAPIS 2 — logika per domain: components/, actions.ts, queries.ts, schema.ts
├── components/
│   ├── ui/      # shadcn/ui (generated — jangan edit manual, update via CLI)
│   └── shared/  # komponen lintas fitur (DataTable, PageHeader, StatCard)
├── server/      # LAPIS 3 — infrastruktur: db, redis, minio, paseto, rbac, queue
├── lib/         # LAPIS 4 — util murni tanpa dependensi
└── generated/   # Prisma Client (di-gitignore, hasil `prisma generate`)
```

## Aturan impor — DITEGAKKAN OTOMATIS oleh ESLint

Aturan ini bukan sekadar konvensi: pelanggaran menggagalkan `npm run lint` (lihat
blok `aturanHierarki` di `eslint.config.mjs`, rule `no-restricted-imports`).

1. `app` hanya mengimpor dari `features` dan `components` — dilarang menyentuh `server`/`generated` langsung.
2. `features` boleh mengimpor `server`, `lib`, `components` — **tidak boleh** mengimpor `app`, dan jangan mengimpor internal feature lain (belum bisa dicek otomatis; yang dipakai bersama dinaikkan ke `components/shared` atau `lib`).
3. `components` harus generik: dilarang mengimpor `app`, `features`, `server`.
4. `server` dan `lib` tidak boleh mengimpor ke atas; `lib` bahkan tanpa dependensi internal sama sekali.
5. Logika perhitungan skor ada di `features/skoring/hitung.ts` — fungsi murni, wajib ada unit test yang diverifikasi terhadap angka Excel sumber.

Catatan: rule mencocokkan path alias `@/...` — selalu impor lintas folder dengan alias, bukan relative `../..`, agar tercakup pemeriksaan.

## Auth & keamanan lintas-lapis

- Gerbang auth/RBAC: `src/proxy.ts` (middleware Next 16) memverifikasi PASETO dari cookie `jpt_access`, memetakan izin dari `src/server/rbac.ts`, dan meneruskan identitas via header `x-user-id` / `x-user-role`. Server actions & route handlers tetap wajib cek izin per-aksi (defense in depth).
- Security headers (CSP tanpa origin eksternal, nosniff, frame DENY, HSTS, dll.) diset global di `next.config.ts`; nginx menambah lapis kedua + `server_tokens off`; notif-service mengeset header dasarnya sendiri.

## Konvensi

- Bahasa domain memakai istilah Indonesia sesuai skema DB (`kegiatan`, `peserta`, `penilaian`).
- Mutasi lewat Server Actions di `features/*/actions.ts`, selalu divalidasi Zod (`schema.ts`) dan dicatat ke `audit_log`.
- Query baca di `features/*/queries.ts`; yang berat dibungkus helper `cached()` dari `server/redis.ts`.
