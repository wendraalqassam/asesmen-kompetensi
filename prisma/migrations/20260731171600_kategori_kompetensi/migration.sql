-- Kelompok baku kompetensi ASN (Permenpan No. 38/2017): Manajerial, Sosial
-- Kultural, Teknis — dipakai pengelompokan tabel Bobot Penilaian per Target
-- Jabatan. Data lama diisi default 'manajerial', lalu kompetensi Perekat
-- Bangsa (satu-satunya kompetensi Sosial Kultural bawaan) dikoreksi manual.
CREATE TYPE "kategori_kompetensi" AS ENUM ('manajerial', 'sosial_kultural', 'teknis');

ALTER TABLE "kompetensi" ADD COLUMN "kategori" "kategori_kompetensi" NOT NULL DEFAULT 'manajerial';

UPDATE "kompetensi" SET "kategori" = 'sosial_kultural' WHERE "kode" = 'PB';
