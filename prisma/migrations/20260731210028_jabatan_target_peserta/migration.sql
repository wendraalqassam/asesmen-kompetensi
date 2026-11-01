-- Jabatan Target peserta (jabatan spesifik yang dituju, mis. "Asesor SDM
-- Aparatur Ahli Madya") — opsional freetext, beda dari kegiatan_jabatan
-- (target jabatan level Kegiatan/batch asesmen).
ALTER TABLE "peserta" ADD COLUMN "jabatan_target" TEXT;
