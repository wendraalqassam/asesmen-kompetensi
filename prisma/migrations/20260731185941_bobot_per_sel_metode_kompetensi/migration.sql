-- Bobot pindah dari level metode (rata utk semua kompetensi yang dicakupnya)
-- ke level SEL metode x kompetensi (kegiatan_jabatan_metode_kompetensi) —
-- tiap pasangan metode-kompetensi sekarang punya bobotnya sendiri, bukan
-- warisan rata dari kegiatan_jabatan_metode. Backfill: tiap baris cakupan
-- yang sudah ada disalin bobotnya dari metode induknya saat itu, admin bebas
-- menyesuaikan per sel sesudahnya.
ALTER TABLE "kegiatan_jabatan_metode_kompetensi" ADD COLUMN "bobot" DECIMAL(5,2) NOT NULL DEFAULT 0;

UPDATE "kegiatan_jabatan_metode_kompetensi" mk
SET "bobot" = m."bobot"
FROM "kegiatan_jabatan_metode" m
WHERE m."kegiatan_jabatan_id" = mk."kegiatan_jabatan_id"
  AND m."metode_id" = mk."metode_id";

ALTER TABLE "kegiatan_jabatan_metode_kompetensi" ALTER COLUMN "bobot" DROP DEFAULT;

ALTER TABLE "kegiatan_jabatan_metode" DROP COLUMN "bobot";
