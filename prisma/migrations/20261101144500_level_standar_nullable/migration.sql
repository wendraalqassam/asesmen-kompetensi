-- AlterTable
ALTER TABLE "kegiatan_jabatan" ALTER COLUMN "level_standar" DROP NOT NULL,
ALTER COLUMN "level_standar" DROP DEFAULT;

-- AlterTable
ALTER TABLE "kegiatan_jabatan_kompetensi" ALTER COLUMN "level_standar" DROP NOT NULL,
ALTER COLUMN "level_standar" DROP DEFAULT;

-- Reset level_standar ke NULL pada kegiatan_jabatan yang belum memiliki bobot penilaian (draft/persiapan)
UPDATE "kegiatan_jabatan_kompetensi"
SET "level_standar" = NULL
WHERE "kegiatan_jabatan_id" IN (
  SELECT kj."id" FROM "kegiatan_jabatan" kj
  WHERE kj."status" IN ('draft', 'persiapan')
    AND kj."id" NOT IN (SELECT DISTINCT "kegiatan_jabatan_id" FROM "kegiatan_jabatan_metode_kompetensi")
);

UPDATE "kegiatan_jabatan"
SET "level_standar" = NULL
WHERE "status" IN ('draft', 'persiapan')
  AND "id" NOT IN (SELECT DISTINCT "kegiatan_jabatan_id" FROM "kegiatan_jabatan_metode_kompetensi");

