-- DropForeignKey
ALTER TABLE "penilaian" DROP CONSTRAINT "penilaian_nilai_indikator_id_fkey";

-- AlterTable
ALTER TABLE "penilaian" ALTER COLUMN "nilai_indikator_id" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "penilaian" ADD CONSTRAINT "penilaian_nilai_indikator_id_fkey" FOREIGN KEY ("nilai_indikator_id") REFERENCES "kegiatan_nilai_indikator"("id") ON DELETE SET NULL ON UPDATE CASCADE;
