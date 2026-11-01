-- Pisahkan jabatan target dari Kegiatan ke entitas baru KegiatanJabatan
-- (satu Kegiatan -> banyak Target Jabatan). Lihat docs/KONSEP-APLIKASI.md bab 1.6.
--
-- Migrasi ini MEMINDAHKAN data lama (bukan reset): tiap kegiatan yang sudah
-- ada otomatis dapat satu KegiatanJabatan baru yang membawa jabatan_target/
-- level_standar/status lama, lalu kegiatan_metode/kegiatan_peserta/
-- kegiatan_skala_nilai/kegiatan_kompetensi_skala_nilai/dokumen dipindah
-- mengikuti KegiatanJabatan barunya. KegiatanJabatanKompetensi hasil migrasi
-- diisi SEMUA kompetensi master (mempertahankan perilaku lama yang implisit
-- "selalu 9") — admin bisa mempersempit nanti lewat menu Kompetensi Simulasi.

-- ===== 1. Tabel KegiatanJabatan + backfill =====

CREATE TABLE "kegiatan_jabatan" (
    "id" UUID NOT NULL,
    "kegiatan_id" UUID NOT NULL,
    "nama_jabatan" TEXT NOT NULL,
    "level_standar" SMALLINT NOT NULL DEFAULT 4,
    "status" "status_kegiatan" NOT NULL DEFAULT 'draft',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "kegiatan_jabatan_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "kegiatan_jabatan_kegiatan_id_idx" ON "kegiatan_jabatan"("kegiatan_id");

ALTER TABLE "kegiatan_jabatan"
    ADD CONSTRAINT "kegiatan_jabatan_kegiatan_id_fkey"
    FOREIGN KEY ("kegiatan_id") REFERENCES "kegiatan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "kegiatan_jabatan" ("id", "kegiatan_id", "nama_jabatan", "level_standar", "status", "created_at", "updated_at")
SELECT gen_random_uuid(), "id", COALESCE(NULLIF("jabatan_target", ''), 'Target Jabatan'), "level_standar", "status", "created_at", "updated_at"
FROM "kegiatan";

-- ===== 2. KegiatanMetode -> KegiatanJabatanMetode =====

CREATE TABLE "kegiatan_jabatan_metode" (
    "kegiatan_jabatan_id" UUID NOT NULL,
    "metode_id" SMALLINT NOT NULL,
    "bobot" DECIMAL(5,2) NOT NULL,
    CONSTRAINT "kegiatan_jabatan_metode_pkey" PRIMARY KEY ("kegiatan_jabatan_id","metode_id")
);

ALTER TABLE "kegiatan_jabatan_metode"
    ADD CONSTRAINT "kegiatan_jabatan_metode_kegiatan_jabatan_id_fkey"
        FOREIGN KEY ("kegiatan_jabatan_id") REFERENCES "kegiatan_jabatan"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    ADD CONSTRAINT "kegiatan_jabatan_metode_metode_id_fkey"
        FOREIGN KEY ("metode_id") REFERENCES "metode"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

INSERT INTO "kegiatan_jabatan_metode" ("kegiatan_jabatan_id", "metode_id", "bobot")
SELECT kj."id", km."metode_id", km."bobot"
FROM "kegiatan_metode" km
JOIN "kegiatan_jabatan" kj ON kj."kegiatan_id" = km."kegiatan_id";

DROP TABLE "kegiatan_metode";

-- ===== 3. KegiatanJabatanKompetensi (baru) — backfill semua kompetensi master =====

CREATE TABLE "kegiatan_jabatan_kompetensi" (
    "kegiatan_jabatan_id" UUID NOT NULL,
    "kompetensi_id" SMALLINT NOT NULL,
    CONSTRAINT "kegiatan_jabatan_kompetensi_pkey" PRIMARY KEY ("kegiatan_jabatan_id","kompetensi_id")
);

ALTER TABLE "kegiatan_jabatan_kompetensi"
    ADD CONSTRAINT "kegiatan_jabatan_kompetensi_kegiatan_jabatan_id_fkey"
        FOREIGN KEY ("kegiatan_jabatan_id") REFERENCES "kegiatan_jabatan"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    ADD CONSTRAINT "kegiatan_jabatan_kompetensi_kompetensi_id_fkey"
        FOREIGN KEY ("kompetensi_id") REFERENCES "kompetensi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

INSERT INTO "kegiatan_jabatan_kompetensi" ("kegiatan_jabatan_id", "kompetensi_id")
SELECT kj."id", k."id" FROM "kegiatan_jabatan" kj CROSS JOIN "kompetensi" k;

-- ===== 4. KegiatanPeserta: kegiatan_id -> kegiatan_jabatan_id, drop jabatan_target/level_kompetensi =====

ALTER TABLE "kegiatan_peserta" ADD COLUMN "kegiatan_jabatan_id" UUID;

UPDATE "kegiatan_peserta" kp SET "kegiatan_jabatan_id" = kj."id"
FROM "kegiatan_jabatan" kj WHERE kj."kegiatan_id" = kp."kegiatan_id";

ALTER TABLE "kegiatan_peserta" ALTER COLUMN "kegiatan_jabatan_id" SET NOT NULL;

ALTER TABLE "kegiatan_peserta" DROP CONSTRAINT "kegiatan_peserta_kegiatan_id_fkey";
DROP INDEX "kegiatan_peserta_kegiatan_id_peserta_id_key";
ALTER TABLE "kegiatan_peserta" DROP COLUMN "kegiatan_id";
ALTER TABLE "kegiatan_peserta" DROP COLUMN "jabatan_target";
ALTER TABLE "kegiatan_peserta" DROP COLUMN "level_kompetensi";

ALTER TABLE "kegiatan_peserta"
    ADD CONSTRAINT "kegiatan_peserta_kegiatan_jabatan_id_fkey"
        FOREIGN KEY ("kegiatan_jabatan_id") REFERENCES "kegiatan_jabatan"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    ADD CONSTRAINT "kegiatan_peserta_kegiatan_jabatan_id_peserta_id_key"
        UNIQUE ("kegiatan_jabatan_id", "peserta_id");

-- ===== 5. KegiatanSkalaNilai: kegiatan_id -> kegiatan_jabatan_id =====

ALTER TABLE "kegiatan_skala_nilai" ADD COLUMN "kegiatan_jabatan_id" UUID;

UPDATE "kegiatan_skala_nilai" ksn SET "kegiatan_jabatan_id" = kj."id"
FROM "kegiatan_jabatan" kj WHERE kj."kegiatan_id" = ksn."kegiatan_id";

ALTER TABLE "kegiatan_skala_nilai" ALTER COLUMN "kegiatan_jabatan_id" SET NOT NULL;

ALTER TABLE "kegiatan_skala_nilai" DROP CONSTRAINT "kegiatan_skala_nilai_kegiatan_id_fkey";
DROP INDEX "kegiatan_skala_nilai_kegiatan_id_idx";
ALTER TABLE "kegiatan_skala_nilai" DROP COLUMN "kegiatan_id";

ALTER TABLE "kegiatan_skala_nilai"
    ADD CONSTRAINT "kegiatan_skala_nilai_kegiatan_jabatan_id_fkey"
        FOREIGN KEY ("kegiatan_jabatan_id") REFERENCES "kegiatan_jabatan"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE INDEX "kegiatan_skala_nilai_kegiatan_jabatan_id_idx" ON "kegiatan_skala_nilai"("kegiatan_jabatan_id");

-- ===== 6. KegiatanKompetensiSkalaNilai: kegiatan_id -> kegiatan_jabatan_id (PK berubah) =====

ALTER TABLE "kegiatan_kompetensi_skala_nilai" ADD COLUMN "kegiatan_jabatan_id" UUID;

UPDATE "kegiatan_kompetensi_skala_nilai" kksn SET "kegiatan_jabatan_id" = kj."id"
FROM "kegiatan_jabatan" kj WHERE kj."kegiatan_id" = kksn."kegiatan_id";

ALTER TABLE "kegiatan_kompetensi_skala_nilai" ALTER COLUMN "kegiatan_jabatan_id" SET NOT NULL;

ALTER TABLE "kegiatan_kompetensi_skala_nilai" DROP CONSTRAINT "kegiatan_kompetensi_skala_nilai_pkey";
ALTER TABLE "kegiatan_kompetensi_skala_nilai" DROP CONSTRAINT "kegiatan_kompetensi_skala_nilai_kegiatan_id_fkey";
ALTER TABLE "kegiatan_kompetensi_skala_nilai" DROP COLUMN "kegiatan_id";

ALTER TABLE "kegiatan_kompetensi_skala_nilai"
    ADD CONSTRAINT "kegiatan_kompetensi_skala_nilai_pkey" PRIMARY KEY ("kegiatan_jabatan_id", "kompetensi_id"),
    ADD CONSTRAINT "kegiatan_kompetensi_skala_nilai_kegiatan_jabatan_id_fkey"
        FOREIGN KEY ("kegiatan_jabatan_id") REFERENCES "kegiatan_jabatan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ===== 7. Dokumen: kegiatan_id -> kegiatan_jabatan_id (nullable, tetap satu dokumen per Target Jabatan) =====

ALTER TABLE "dokumen" ADD COLUMN "kegiatan_jabatan_id" UUID;

UPDATE "dokumen" d SET "kegiatan_jabatan_id" = kj."id"
FROM "kegiatan_jabatan" kj WHERE kj."kegiatan_id" = d."kegiatan_id";

ALTER TABLE "dokumen" DROP CONSTRAINT "dokumen_kegiatan_id_fkey";
DROP INDEX "dokumen_kegiatan_id_jenis_idx";
ALTER TABLE "dokumen" DROP COLUMN "kegiatan_id";

ALTER TABLE "dokumen"
    ADD CONSTRAINT "dokumen_kegiatan_jabatan_id_fkey"
        FOREIGN KEY ("kegiatan_jabatan_id") REFERENCES "kegiatan_jabatan"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "dokumen_kegiatan_jabatan_id_jenis_idx" ON "dokumen"("kegiatan_jabatan_id", "jenis");

-- ===== 8. Kegiatan: buang kolom yang sudah pindah ke KegiatanJabatan =====

ALTER TABLE "kegiatan" DROP COLUMN "jabatan_target";
ALTER TABLE "kegiatan" DROP COLUMN "level_standar";
ALTER TABLE "kegiatan" DROP COLUMN "status";
