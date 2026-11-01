-- Bobot default pindah dari level metode (satu angka rata dibagikan ke semua
-- kompetensi yang dicakupnya) ke level SEL metode x kompetensi (kamus master
-- metode_kompetensi) — sama pola dgn migrasi 20260731185941 di level Target
-- Jabatan. Backfill: baris kamus yang sudah ada disalin bobotnya dari
-- Metode.bobot_default saat itu, admin bebas menyesuaikan per kompetensi
-- sesudahnya lewat dialog "Atur Bobot per Kompetensi" di /master.
ALTER TABLE "metode_kompetensi" ADD COLUMN "bobot" DECIMAL(5,2) NOT NULL DEFAULT 0;

UPDATE "metode_kompetensi" mk
SET "bobot" = m."bobot_default"
FROM "metode" m
WHERE m."id" = mk."metode_id";

ALTER TABLE "metode_kompetensi" ALTER COLUMN "bobot" DROP DEFAULT;

ALTER TABLE "metode" DROP COLUMN "bobot_default";
