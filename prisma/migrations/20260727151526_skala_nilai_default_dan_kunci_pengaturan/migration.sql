-- Template Skala Nilai default (dikelola di /master, lihat schema.prisma).
-- Dipakai sbg titik awal saat Target Jabatan baru dibuat -- sama pola dgn
-- Metode.bobot_default. Tidak ada backfill: fitur baru, admin isi sendiri
-- lewat /master kalau mau ada default (kalau kosong, Target Jabatan baru
-- tetap dibuat tanpa Skala Nilai, sama seperti perilaku sebelum ini ada).

CREATE TABLE "skala_nilai_default" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "nama" TEXT NOT NULL,
    CONSTRAINT "skala_nilai_default_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "skala_nilai_default_opsi" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "skala_nilai_default_id" UUID NOT NULL,
    "label" TEXT NOT NULL,
    "skor" DECIMAL(4,2) NOT NULL,
    "urutan" SMALLINT NOT NULL,
    CONSTRAINT "skala_nilai_default_opsi_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "skala_nilai_default_opsi_skala_nilai_default_id_idx" ON "skala_nilai_default_opsi"("skala_nilai_default_id");

ALTER TABLE "skala_nilai_default_opsi"
    ADD CONSTRAINT "skala_nilai_default_opsi_skala_nilai_default_id_fkey"
        FOREIGN KEY ("skala_nilai_default_id") REFERENCES "skala_nilai_default"("id") ON DELETE CASCADE ON UPDATE CASCADE;
