-- Pisahkan Indikator (teks bebas, ringkas) dari Evidence (narasi HTML WYSIWYG)
-- pada form penilaian asesor — sebelumnya digabung jadi satu field.
ALTER TABLE "penilaian" ADD COLUMN "indikator" TEXT;
