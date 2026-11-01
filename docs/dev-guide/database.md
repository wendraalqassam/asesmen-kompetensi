# Database

Skema: `prisma/schema.prisma` (sumber kebenaran) — diturunkan dari KONSEP-APLIKASI.md bab 3.

- Migrasi: `npm run db:migrate`
- Seed master: `npm run db:seed`
- Browse data: `npm run db:studio`

Aturan: perubahan struktur SELALU lewat migrasi Prisma, tidak pernah SQL manual.
