-- Arsip konfigurasi (bobot, kompetensi, metode, skala nilai, roster peserta)
-- Target Jabatan saat difinalisasi — lihat komentar model KegiatanJabatanSnapshot
-- di schema.prisma. Satu baris per Target Jabatan (unique), ditimpa tiap
-- difinalisasi ulang.
CREATE TABLE "kegiatan_jabatan_snapshot" (
    "id" UUID NOT NULL,
    "kegiatan_jabatan_id" UUID NOT NULL,
    "data" JSONB NOT NULL,
    "dibuat_pada" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dibuat_oleh" UUID,

    CONSTRAINT "kegiatan_jabatan_snapshot_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "kegiatan_jabatan_snapshot_kegiatan_jabatan_id_key" ON "kegiatan_jabatan_snapshot"("kegiatan_jabatan_id");

-- AddForeignKey
ALTER TABLE "kegiatan_jabatan_snapshot" ADD CONSTRAINT "kegiatan_jabatan_snapshot_kegiatan_jabatan_id_fkey" FOREIGN KEY ("kegiatan_jabatan_id") REFERENCES "kegiatan_jabatan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kegiatan_jabatan_snapshot" ADD CONSTRAINT "kegiatan_jabatan_snapshot_dibuat_oleh_fkey" FOREIGN KEY ("dibuat_oleh") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
