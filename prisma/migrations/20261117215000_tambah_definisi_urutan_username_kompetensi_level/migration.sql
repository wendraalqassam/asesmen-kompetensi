-- AlterTable: kompetensi tambah definisi
ALTER TABLE "kompetensi" ADD COLUMN IF NOT EXISTS "definisi" TEXT;

-- AlterTable: metode tambah urutan
ALTER TABLE "metode" ADD COLUMN IF NOT EXISTS "urutan" SMALLINT NOT NULL DEFAULT 1;

-- AlterTable: users tambah username
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "username" TEXT;

-- Update existing users to have default username from email if null
UPDATE "users" SET "username" = LOWER(SPLIT_PART("email", '@', 1)) WHERE "username" IS NULL;

-- Set username NOT NULL and UNIQUE
ALTER TABLE "users" ALTER COLUMN "username" SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "users_username_key" ON "users"("username");

-- CreateTable: kompetensi_level
CREATE TABLE IF NOT EXISTS "kompetensi_level" (
    "id" SERIAL NOT NULL,
    "kompetensi_id" SMALLINT NOT NULL,
    "level" SMALLINT NOT NULL,
    "nama_level" TEXT,
    "deskripsi" TEXT NOT NULL,
    "indikator" TEXT[] DEFAULT ARRAY[]::TEXT[],

    CONSTRAINT "kompetensi_level_pkey" PRIMARY KEY ("id")
);

-- CreateIndex: unique kompetensi_id + level
CREATE UNIQUE INDEX IF NOT EXISTS "kompetensi_level_kompetensi_id_level_key" ON "kompetensi_level"("kompetensi_id", "level");

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'kompetensi_level_kompetensi_id_fkey'
    ) THEN
        ALTER TABLE "kompetensi_level" ADD CONSTRAINT "kompetensi_level_kompetensi_id_fkey"
        FOREIGN KEY ("kompetensi_id") REFERENCES "kompetensi"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
