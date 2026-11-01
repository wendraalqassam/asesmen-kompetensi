-- Kompetensi bisa dinonaktifkan (bukan dihapus permanen) dari Master Data —
-- lihat docs/KONSEP-APLIKASI.md. Nonaktif = tidak lagi ditawarkan sbg pilihan
-- BARU di Kompetensi Simulasi, tapi baris & semua referensinya tetap utuh.
ALTER TABLE "kompetensi" ADD COLUMN "aktif" BOOLEAN NOT NULL DEFAULT true;
