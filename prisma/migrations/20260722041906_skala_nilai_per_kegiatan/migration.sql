-- DropForeignKey
ALTER TABLE "kegiatan_nilai_indikator" DROP CONSTRAINT "kegiatan_nilai_indikator_kegiatan_id_fkey";

-- DropForeignKey
ALTER TABLE "kegiatan_nilai_indikator" DROP CONSTRAINT "kegiatan_nilai_indikator_kompetensi_id_fkey";

-- DropForeignKey
ALTER TABLE "penilaian" DROP CONSTRAINT "penilaian_nilai_indikator_id_fkey";

-- AlterTable
ALTER TABLE "penilaian" DROP COLUMN "nilai_indikator_id",
ADD COLUMN     "skala_nilai_opsi_id" UUID;

-- DropTable
DROP TABLE "kegiatan_nilai_indikator";

-- CreateTable
CREATE TABLE "kegiatan_skala_nilai" (
    "id" UUID NOT NULL,
    "kegiatan_id" UUID NOT NULL,
    "nama" TEXT NOT NULL,

    CONSTRAINT "kegiatan_skala_nilai_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kegiatan_skala_nilai_opsi" (
    "id" UUID NOT NULL,
    "skala_nilai_id" UUID NOT NULL,
    "label" TEXT NOT NULL,
    "skor" DECIMAL(4,2) NOT NULL,
    "urutan" SMALLINT NOT NULL,

    CONSTRAINT "kegiatan_skala_nilai_opsi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kegiatan_kompetensi_skala_nilai" (
    "kegiatan_id" UUID NOT NULL,
    "kompetensi_id" SMALLINT NOT NULL,
    "skala_nilai_id" UUID NOT NULL,

    CONSTRAINT "kegiatan_kompetensi_skala_nilai_pkey" PRIMARY KEY ("kegiatan_id","kompetensi_id")
);

-- CreateIndex
CREATE INDEX "kegiatan_skala_nilai_kegiatan_id_idx" ON "kegiatan_skala_nilai"("kegiatan_id");

-- CreateIndex
CREATE INDEX "kegiatan_skala_nilai_opsi_skala_nilai_id_idx" ON "kegiatan_skala_nilai_opsi"("skala_nilai_id");

-- AddForeignKey
ALTER TABLE "kegiatan_skala_nilai" ADD CONSTRAINT "kegiatan_skala_nilai_kegiatan_id_fkey" FOREIGN KEY ("kegiatan_id") REFERENCES "kegiatan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kegiatan_skala_nilai_opsi" ADD CONSTRAINT "kegiatan_skala_nilai_opsi_skala_nilai_id_fkey" FOREIGN KEY ("skala_nilai_id") REFERENCES "kegiatan_skala_nilai"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kegiatan_kompetensi_skala_nilai" ADD CONSTRAINT "kegiatan_kompetensi_skala_nilai_kegiatan_id_fkey" FOREIGN KEY ("kegiatan_id") REFERENCES "kegiatan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kegiatan_kompetensi_skala_nilai" ADD CONSTRAINT "kegiatan_kompetensi_skala_nilai_kompetensi_id_fkey" FOREIGN KEY ("kompetensi_id") REFERENCES "kompetensi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kegiatan_kompetensi_skala_nilai" ADD CONSTRAINT "kegiatan_kompetensi_skala_nilai_skala_nilai_id_fkey" FOREIGN KEY ("skala_nilai_id") REFERENCES "kegiatan_skala_nilai"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penilaian" ADD CONSTRAINT "penilaian_skala_nilai_opsi_id_fkey" FOREIGN KEY ("skala_nilai_opsi_id") REFERENCES "kegiatan_skala_nilai_opsi"("id") ON DELETE SET NULL ON UPDATE CASCADE;

