-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "user_role" AS ENUM ('admin', 'asesor', 'pimpinan');

-- CreateEnum
CREATE TYPE "status_kegiatan" AS ENUM ('draft', 'persiapan', 'berlangsung', 'review', 'final');

-- CreateEnum
CREATE TYPE "status_penilaian" AS ENUM ('draft', 'submitted');

-- CreateEnum
CREATE TYPE "rekomendasi" AS ENUM ('MEMENUHI_SYARAT', 'MASIH_MEMENUHI_SYARAT', 'KURANG_MEMENUHI_SYARAT');

-- CreateEnum
CREATE TYPE "status_dokumen" AS ENUM ('draft', 'menunggu_ttd', 'ditandatangani', 'dibatalkan');

-- CreateEnum
CREATE TYPE "metode_ttd" AS ENUM ('digital_signature', 'bsre');

-- CreateEnum
CREATE TYPE "kanal_notif" AS ENUM ('email', 'whatsapp');

-- CreateEnum
CREATE TYPE "status_notif" AS ENUM ('antri', 'terkirim', 'gagal');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "nama" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "user_role" NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kompetensi" (
    "id" SMALLINT NOT NULL,
    "kode" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "urutan" SMALLINT NOT NULL,

    CONSTRAINT "kompetensi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "metode" (
    "id" SMALLINT NOT NULL,
    "kode" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "input_oleh" "user_role" NOT NULL,
    "bobot_default" DECIMAL(5,2) NOT NULL,

    CONSTRAINT "metode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "metode_kompetensi" (
    "metode_id" SMALLINT NOT NULL,
    "kompetensi_id" SMALLINT NOT NULL,

    CONSTRAINT "metode_kompetensi_pkey" PRIMARY KEY ("metode_id","kompetensi_id")
);

-- CreateTable
CREATE TABLE "indikator_perilaku" (
    "id" SERIAL NOT NULL,
    "kompetensi_id" SMALLINT NOT NULL,
    "level" SMALLINT NOT NULL,
    "kode" TEXT NOT NULL,
    "deskripsi" TEXT NOT NULL,

    CONSTRAINT "indikator_perilaku_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mapping_skor" (
    "level" SMALLINT NOT NULL,
    "jumlah_indikator" SMALLINT NOT NULL,
    "skor" DECIMAL(4,2) NOT NULL,

    CONSTRAINT "mapping_skor_pkey" PRIMARY KEY ("level","jumlah_indikator")
);

-- CreateTable
CREATE TABLE "kegiatan" (
    "id" UUID NOT NULL,
    "judul" TEXT NOT NULL,
    "tujuan" TEXT,
    "jabatan_target" TEXT,
    "metode_asesmen" TEXT,
    "level_standar" SMALLINT NOT NULL DEFAULT 4,
    "tanggal_mulai" DATE,
    "tanggal_selesai" DATE,
    "status" "status_kegiatan" NOT NULL DEFAULT 'draft',
    "created_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "kegiatan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kegiatan_metode" (
    "kegiatan_id" UUID NOT NULL,
    "metode_id" SMALLINT NOT NULL,
    "bobot" DECIMAL(5,2) NOT NULL,

    CONSTRAINT "kegiatan_metode_pkey" PRIMARY KEY ("kegiatan_id","metode_id")
);

-- CreateTable
CREATE TABLE "peserta" (
    "id" UUID NOT NULL,
    "nip" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "jabatan_saat_ini" TEXT,
    "unit_kerja" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "peserta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kegiatan_peserta" (
    "id" UUID NOT NULL,
    "kegiatan_id" UUID NOT NULL,
    "peserta_id" UUID NOT NULL,
    "no_urut" SMALLINT,
    "jabatan_target" TEXT NOT NULL,
    "level_kompetensi" SMALLINT NOT NULL,

    CONSTRAINT "kegiatan_peserta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "penugasan_asesor" (
    "id" UUID NOT NULL,
    "kegiatan_peserta_id" UUID NOT NULL,
    "metode_id" SMALLINT NOT NULL,
    "asesor_id" UUID NOT NULL,

    CONSTRAINT "penugasan_asesor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "penilaian" (
    "id" UUID NOT NULL,
    "kegiatan_peserta_id" UUID NOT NULL,
    "metode_id" SMALLINT NOT NULL,
    "kompetensi_id" SMALLINT NOT NULL,
    "dinilai_oleh" UUID NOT NULL,
    "evidence" TEXT,
    "skor" DECIMAL(4,2) NOT NULL,
    "status" "status_penilaian" NOT NULL DEFAULT 'draft',
    "submitted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "penilaian_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "penilaian_indikator" (
    "penilaian_id" UUID NOT NULL,
    "indikator_id" INTEGER NOT NULL,

    CONSTRAINT "penilaian_indikator_pkey" PRIMARY KEY ("penilaian_id","indikator_id")
);

-- CreateTable
CREATE TABLE "hasil_peserta" (
    "id" UUID NOT NULL,
    "kegiatan_peserta_id" UUID NOT NULL,
    "total_skor" DECIMAL(6,3) NOT NULL,
    "total_standar" DECIMAL(6,2) NOT NULL,
    "jpm" DECIMAL(6,4) NOT NULL,
    "rekomendasi" "rekomendasi" NOT NULL,
    "generated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "generated_by" UUID,

    CONSTRAINT "hasil_peserta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hasil_kompetensi" (
    "hasil_peserta_id" UUID NOT NULL,
    "kompetensi_id" SMALLINT NOT NULL,
    "capaian" DECIMAL(5,3) NOT NULL,

    CONSTRAINT "hasil_kompetensi_pkey" PRIMARY KEY ("hasil_peserta_id","kompetensi_id")
);

-- CreateTable
CREATE TABLE "dokumen" (
    "id" UUID NOT NULL,
    "kegiatan_id" UUID,
    "jenis" TEXT NOT NULL,
    "nama_file" TEXT NOT NULL,
    "object_key" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "ukuran" BIGINT,
    "sha256" TEXT NOT NULL,
    "status" "status_dokumen" NOT NULL DEFAULT 'draft',
    "created_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dokumen_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dokumen_ttd" (
    "id" UUID NOT NULL,
    "dokumen_id" UUID NOT NULL,
    "ditandatangani_oleh" UUID NOT NULL,
    "metode" "metode_ttd" NOT NULL,
    "kode_verifikasi" TEXT NOT NULL,
    "signed_object_key" TEXT NOT NULL,
    "signed_sha256" TEXT NOT NULL,
    "catatan" TEXT,
    "signed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dokumen_ttd_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifikasi" (
    "id" UUID NOT NULL,
    "kanal" "kanal_notif" NOT NULL,
    "penerima" TEXT NOT NULL,
    "user_id" UUID,
    "template" TEXT NOT NULL,
    "isi" JSONB NOT NULL,
    "provider" TEXT,
    "status" "status_notif" NOT NULL DEFAULT 'antri',
    "error" TEXT,
    "dikirim_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifikasi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app_setting" (
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "updated_by" UUID,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "app_setting_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "audit_log" (
    "id" BIGSERIAL NOT NULL,
    "user_id" UUID,
    "aksi" TEXT NOT NULL,
    "entitas" TEXT NOT NULL,
    "entitas_id" TEXT,
    "detail" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_log_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "kompetensi_kode_key" ON "kompetensi"("kode");

-- CreateIndex
CREATE UNIQUE INDEX "metode_kode_key" ON "metode"("kode");

-- CreateIndex
CREATE UNIQUE INDEX "indikator_perilaku_kompetensi_id_kode_key" ON "indikator_perilaku"("kompetensi_id", "kode");

-- CreateIndex
CREATE UNIQUE INDEX "peserta_nip_key" ON "peserta"("nip");

-- CreateIndex
CREATE UNIQUE INDEX "kegiatan_peserta_kegiatan_id_peserta_id_key" ON "kegiatan_peserta"("kegiatan_id", "peserta_id");

-- CreateIndex
CREATE INDEX "penugasan_asesor_asesor_id_idx" ON "penugasan_asesor"("asesor_id");

-- CreateIndex
CREATE UNIQUE INDEX "penugasan_asesor_kegiatan_peserta_id_metode_id_key" ON "penugasan_asesor"("kegiatan_peserta_id", "metode_id");

-- CreateIndex
CREATE INDEX "penilaian_dinilai_oleh_status_idx" ON "penilaian"("dinilai_oleh", "status");

-- CreateIndex
CREATE INDEX "penilaian_kegiatan_peserta_id_idx" ON "penilaian"("kegiatan_peserta_id");

-- CreateIndex
CREATE UNIQUE INDEX "penilaian_kegiatan_peserta_id_metode_id_kompetensi_id_key" ON "penilaian"("kegiatan_peserta_id", "metode_id", "kompetensi_id");

-- CreateIndex
CREATE UNIQUE INDEX "hasil_peserta_kegiatan_peserta_id_key" ON "hasil_peserta"("kegiatan_peserta_id");

-- CreateIndex
CREATE INDEX "dokumen_kegiatan_id_jenis_idx" ON "dokumen"("kegiatan_id", "jenis");

-- CreateIndex
CREATE UNIQUE INDEX "dokumen_ttd_kode_verifikasi_key" ON "dokumen_ttd"("kode_verifikasi");

-- CreateIndex
CREATE INDEX "notifikasi_status_kanal_idx" ON "notifikasi"("status", "kanal");

-- CreateIndex
CREATE INDEX "audit_log_entitas_entitas_id_idx" ON "audit_log"("entitas", "entitas_id");

-- AddForeignKey
ALTER TABLE "metode_kompetensi" ADD CONSTRAINT "metode_kompetensi_metode_id_fkey" FOREIGN KEY ("metode_id") REFERENCES "metode"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "metode_kompetensi" ADD CONSTRAINT "metode_kompetensi_kompetensi_id_fkey" FOREIGN KEY ("kompetensi_id") REFERENCES "kompetensi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "indikator_perilaku" ADD CONSTRAINT "indikator_perilaku_kompetensi_id_fkey" FOREIGN KEY ("kompetensi_id") REFERENCES "kompetensi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kegiatan" ADD CONSTRAINT "kegiatan_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kegiatan_metode" ADD CONSTRAINT "kegiatan_metode_kegiatan_id_fkey" FOREIGN KEY ("kegiatan_id") REFERENCES "kegiatan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kegiatan_metode" ADD CONSTRAINT "kegiatan_metode_metode_id_fkey" FOREIGN KEY ("metode_id") REFERENCES "metode"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kegiatan_peserta" ADD CONSTRAINT "kegiatan_peserta_kegiatan_id_fkey" FOREIGN KEY ("kegiatan_id") REFERENCES "kegiatan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kegiatan_peserta" ADD CONSTRAINT "kegiatan_peserta_peserta_id_fkey" FOREIGN KEY ("peserta_id") REFERENCES "peserta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penugasan_asesor" ADD CONSTRAINT "penugasan_asesor_kegiatan_peserta_id_fkey" FOREIGN KEY ("kegiatan_peserta_id") REFERENCES "kegiatan_peserta"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penugasan_asesor" ADD CONSTRAINT "penugasan_asesor_metode_id_fkey" FOREIGN KEY ("metode_id") REFERENCES "metode"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penugasan_asesor" ADD CONSTRAINT "penugasan_asesor_asesor_id_fkey" FOREIGN KEY ("asesor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penilaian" ADD CONSTRAINT "penilaian_kegiatan_peserta_id_fkey" FOREIGN KEY ("kegiatan_peserta_id") REFERENCES "kegiatan_peserta"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penilaian" ADD CONSTRAINT "penilaian_metode_id_fkey" FOREIGN KEY ("metode_id") REFERENCES "metode"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penilaian" ADD CONSTRAINT "penilaian_kompetensi_id_fkey" FOREIGN KEY ("kompetensi_id") REFERENCES "kompetensi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penilaian" ADD CONSTRAINT "penilaian_dinilai_oleh_fkey" FOREIGN KEY ("dinilai_oleh") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penilaian_indikator" ADD CONSTRAINT "penilaian_indikator_penilaian_id_fkey" FOREIGN KEY ("penilaian_id") REFERENCES "penilaian"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penilaian_indikator" ADD CONSTRAINT "penilaian_indikator_indikator_id_fkey" FOREIGN KEY ("indikator_id") REFERENCES "indikator_perilaku"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hasil_peserta" ADD CONSTRAINT "hasil_peserta_kegiatan_peserta_id_fkey" FOREIGN KEY ("kegiatan_peserta_id") REFERENCES "kegiatan_peserta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hasil_peserta" ADD CONSTRAINT "hasil_peserta_generated_by_fkey" FOREIGN KEY ("generated_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hasil_kompetensi" ADD CONSTRAINT "hasil_kompetensi_hasil_peserta_id_fkey" FOREIGN KEY ("hasil_peserta_id") REFERENCES "hasil_peserta"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hasil_kompetensi" ADD CONSTRAINT "hasil_kompetensi_kompetensi_id_fkey" FOREIGN KEY ("kompetensi_id") REFERENCES "kompetensi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dokumen" ADD CONSTRAINT "dokumen_kegiatan_id_fkey" FOREIGN KEY ("kegiatan_id") REFERENCES "kegiatan"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dokumen" ADD CONSTRAINT "dokumen_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dokumen_ttd" ADD CONSTRAINT "dokumen_ttd_dokumen_id_fkey" FOREIGN KEY ("dokumen_id") REFERENCES "dokumen"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dokumen_ttd" ADD CONSTRAINT "dokumen_ttd_ditandatangani_oleh_fkey" FOREIGN KEY ("ditandatangani_oleh") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifikasi" ADD CONSTRAINT "notifikasi_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "app_setting" ADD CONSTRAINT "app_setting_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

