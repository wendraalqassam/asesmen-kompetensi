-- Tambah kolom identitas pegawai di form Tambah Peserta (semua opsional,
-- data lama tidak wajib diisi ulang) — lihat features/peserta.
CREATE TYPE "jenis_kelamin" AS ENUM ('laki_laki', 'perempuan');

ALTER TABLE "peserta"
    ADD COLUMN "pangkat_golongan" TEXT,
    ADD COLUMN "pendidikan_terakhir" TEXT,
    ADD COLUMN "jenis_kelamin" "jenis_kelamin",
    ADD COLUMN "unit_organisasi_induk" TEXT;
