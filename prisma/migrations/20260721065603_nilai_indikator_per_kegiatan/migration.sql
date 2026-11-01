/*
  Warnings:

  - You are about to drop the `penilaian_indikator` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `nilai_indikator_id` to the `penilaian` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "penilaian_indikator" DROP CONSTRAINT "penilaian_indikator_indikator_id_fkey";

-- DropForeignKey
ALTER TABLE "penilaian_indikator" DROP CONSTRAINT "penilaian_indikator_penilaian_id_fkey";

-- AlterTable
ALTER TABLE "penilaian" ADD COLUMN     "nilai_indikator_id" UUID NOT NULL;

-- DropTable
DROP TABLE "penilaian_indikator";

-- CreateTable
CREATE TABLE "kegiatan_nilai_indikator" (
    "id" UUID NOT NULL,
    "kegiatan_id" UUID NOT NULL,
    "kompetensi_id" SMALLINT NOT NULL,
    "label" TEXT NOT NULL,
    "skor" DECIMAL(4,2) NOT NULL,
    "urutan" SMALLINT NOT NULL,

    CONSTRAINT "kegiatan_nilai_indikator_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "kegiatan_nilai_indikator_kegiatan_id_kompetensi_id_idx" ON "kegiatan_nilai_indikator"("kegiatan_id", "kompetensi_id");

-- AddForeignKey
ALTER TABLE "kegiatan_nilai_indikator" ADD CONSTRAINT "kegiatan_nilai_indikator_kegiatan_id_fkey" FOREIGN KEY ("kegiatan_id") REFERENCES "kegiatan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kegiatan_nilai_indikator" ADD CONSTRAINT "kegiatan_nilai_indikator_kompetensi_id_fkey" FOREIGN KEY ("kompetensi_id") REFERENCES "kompetensi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penilaian" ADD CONSTRAINT "penilaian_nilai_indikator_id_fkey" FOREIGN KEY ("nilai_indikator_id") REFERENCES "kegiatan_nilai_indikator"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
