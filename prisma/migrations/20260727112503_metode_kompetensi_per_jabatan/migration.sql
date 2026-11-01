-- Kompetensi mana yang dinilai metode tertentu, per Target Jabatan (bukan
-- lagi cuma ikut kamus master metode_kompetensi secara implisit). Lihat
-- docs/KONSEP-APLIKASI.md bab 1.6.
--
-- Backfill: utk Target Jabatan yang sudah ada, isi dari irisan metode yang
-- sudah dipilih (kegiatan_jabatan_metode) x kompetensi yang sudah dipilih
-- (kegiatan_jabatan_kompetensi) x kamus master (metode_kompetensi) — ini
-- PERSIS nilai yang selama ini dipakai sistem secara implisit, jadi
-- perilaku existing tidak berubah sebelum admin mengubahnya sendiri.

CREATE TABLE "kegiatan_jabatan_metode_kompetensi" (
    "kegiatan_jabatan_id" UUID NOT NULL,
    "metode_id" SMALLINT NOT NULL,
    "kompetensi_id" SMALLINT NOT NULL,
    CONSTRAINT "kegiatan_jabatan_metode_kompetensi_pkey" PRIMARY KEY ("kegiatan_jabatan_id","metode_id","kompetensi_id")
);

ALTER TABLE "kegiatan_jabatan_metode_kompetensi"
    ADD CONSTRAINT "kegiatan_jabatan_metode_kompetensi_kegiatan_jabatan_id_fkey"
        FOREIGN KEY ("kegiatan_jabatan_id") REFERENCES "kegiatan_jabatan"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    ADD CONSTRAINT "kegiatan_jabatan_metode_kompetensi_metode_id_fkey"
        FOREIGN KEY ("metode_id") REFERENCES "metode"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    ADD CONSTRAINT "kegiatan_jabatan_metode_kompetensi_kompetensi_id_fkey"
        FOREIGN KEY ("kompetensi_id") REFERENCES "kompetensi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

INSERT INTO "kegiatan_jabatan_metode_kompetensi" ("kegiatan_jabatan_id", "metode_id", "kompetensi_id")
SELECT DISTINCT kjm."kegiatan_jabatan_id", mk."metode_id", mk."kompetensi_id"
FROM "kegiatan_jabatan_metode" kjm
JOIN "metode_kompetensi" mk ON mk."metode_id" = kjm."metode_id"
JOIN "kegiatan_jabatan_kompetensi" kjk
    ON kjk."kegiatan_jabatan_id" = kjm."kegiatan_jabatan_id" AND kjk."kompetensi_id" = mk."kompetensi_id";
