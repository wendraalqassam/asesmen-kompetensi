-- Level Standar pindah dari SATU nilai per Target Jabatan (kegiatan_jabatan.
-- level_standar) jadi per-kompetensi (kegiatan_jabatan_kompetensi.level_standar)
-- -- tiap kompetensi boleh punya standar berbeda. kegiatan_jabatan.level_standar
-- TETAP ADA, sekarang cuma nilai awal saat kompetensi baru ditambahkan.
ALTER TABLE "kegiatan_jabatan_kompetensi" ADD COLUMN "level_standar" SMALLINT NOT NULL DEFAULT 4;

-- Backfill: baris yang sudah ada mewarisi level Target Jabatan-nya saat ini,
-- supaya Total Standar/JPM Target Jabatan yang sudah berjalan/final TIDAK
-- ikut berubah akibat migrasi ini.
UPDATE "kegiatan_jabatan_kompetensi" kjk
SET "level_standar" = kj."level_standar"
FROM "kegiatan_jabatan" kj
WHERE kj."id" = kjk."kegiatan_jabatan_id";
