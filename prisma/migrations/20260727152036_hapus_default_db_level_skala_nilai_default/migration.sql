-- Migrasi sebelumnya (20260727151526) sempat menulis DEFAULT gen_random_uuid()
-- level-DB utk id kedua tabel ini -- tidak konsisten dgn skema (id di-generate
-- Prisma Client via @default(uuid()), bukan lewat DB default, sama seperti
-- tabel ber-UUID lain di proyek ini). Migrasi drift-correction ini dibuat
-- otomatis oleh `prisma migrate dev` dan menyamakannya ke konvensi yang benar.

-- AlterTable
ALTER TABLE "skala_nilai_default" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "skala_nilai_default_opsi" ALTER COLUMN "id" DROP DEFAULT;
