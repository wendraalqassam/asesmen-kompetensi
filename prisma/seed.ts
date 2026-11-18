// Seed data master — sumber: docs/KONSEP-APLIKASI.md bab 1
// Jalankan: npx prisma db seed
import "dotenv/config";
import argon2 from "argon2";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, UserRole } from "../src/generated/prisma/client";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const KOMPETENSI = [
  { id: 1, kode: "INT", nama: "Integritas", kategori: "manajerial" as const },
  { id: 2, kode: "KS", nama: "Kerja Sama", kategori: "manajerial" as const },
  { id: 3, kode: "KOM", nama: "Komunikasi", kategori: "manajerial" as const },
  { id: 4, kode: "OPH", nama: "Orientasi pada Hasil", kategori: "manajerial" as const },
  { id: 5, kode: "PP", nama: "Pelayanan Publik", kategori: "manajerial" as const },
  { id: 6, kode: "PDOL", nama: "Pengembangan Diri dan Orang Lain", kategori: "manajerial" as const },
  { id: 7, kode: "MP", nama: "Mengelola Perubahan", kategori: "manajerial" as const },
  { id: 8, kode: "PK", nama: "Pengambilan Keputusan", kategori: "manajerial" as const },
  { id: 9, kode: "PB", nama: "Perekat Bangsa", kategori: "sosial_kultural" as const },
];

const METODE = [
  { id: 7, kode: "APK", nama: "Asesmen Prediksi Kompetensi", inputOleh: UserRole.admin, urutan: 1 },
  { id: 1, kode: "SJT", nama: "Situational Judgement Test", inputOleh: UserRole.admin, urutan: 2 },
  { id: 2, kode: "AK", nama: "Simulasi Analisa Kasus", inputOleh: UserRole.asesor, urutan: 3 },
  { id: 3, kode: "LGD", nama: "Simulasi LGD", inputOleh: UserRole.asesor, urutan: 4 },
  { id: 4, kode: "INTRAY", nama: "Simulasi In-Tray", inputOleh: UserRole.asesor, urutan: 5 },
  { id: 6, kode: "PRESENTASI", nama: "Simulasi Presentasi", inputOleh: UserRole.asesor, urutan: 6 },
  { id: 5, kode: "WAWANCARA", nama: "Wawancara Kompetensi", inputOleh: UserRole.asesor, urutan: 7 },
];

// Cakupan + bobot default tiap metode, per kompetensi.
// Defaultnya dikosongkan (0 semua) — admin dapat mengatur bobot melalui
// dialog "Atur Bobot per Kompetensi" di /master jika diperlukan.
const METODE_KOMPETENSI: Record<number, { kompetensiId: number; bobot: number }[]> = {
  1: [],
  2: [],
  3: [],
  4: [],
  5: [],
  6: [],
  7: [],
};

const APP_SETTINGS: { key: string; value: object }[] = [
  { key: "ui_theme", value: { theme: "government-clean" } },
  // Ambang JPM: >=0.80 MS, 0.68-<0.80 MMS, <0.68 KMS
  { key: "ambang_rekomendasi", value: { memenuhi: 0.8, masihMemenuhi: 0.68 } },
  { key: "wa_provider", value: { provider: "wwebjs" } },
];

/**
 * Akun super_admin BUKAN dibuat lewat Manajemen Pengguna (role ini sengaja
 * tidak ada di dropdown UI) — satu-satunya cara membuatnya adalah lewat
 * variabel SUPER_ADMIN_EMAIL/SUPER_ADMIN_PASSWORD di .env, di-upsert setiap
 * kali seed dijalankan (idempotent — aman dipanggil berulang, dan rotasi
 * password cukup ganti .env lalu jalankan ulang `npx prisma db seed`).
 */
async function bootstrapSuperAdmin() {
  const email = process.env.SUPER_ADMIN_EMAIL;
  const password = process.env.SUPER_ADMIN_PASSWORD;
  if (!email || !password) {
    console.log("[seed] SUPER_ADMIN_EMAIL/SUPER_ADMIN_PASSWORD tidak diset — lewati bootstrap akun super admin.");
    return;
  }

  const nama = process.env.SUPER_ADMIN_NAMA ?? "Super Admin";
  const username = process.env.SUPER_ADMIN_USERNAME ?? "superadmin";
  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });

  const existingByEmail = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  const existingByUsername = await prisma.user.findUnique({ where: { username } });

  if (existingByEmail) {
    await prisma.user.update({
      where: { id: existingByEmail.id },
      data: { nama, username, passwordHash, role: UserRole.super_admin, isActive: true },
    });
    console.log(`[seed] Akun super admin (${email}) dipastikan ada & diperbarui.`);
  } else if (existingByUsername) {
    await prisma.user.update({
      where: { id: existingByUsername.id },
      data: { nama, email: email.toLowerCase(), passwordHash, role: UserRole.super_admin, isActive: true },
    });
    console.log(`[seed] Akun super admin (username: ${username}) diperbarui dengan email ${email}.`);
  } else {
    await prisma.user.create({
      data: { nama, email: email.toLowerCase(), username, passwordHash, role: UserRole.super_admin, isActive: true },
    });
    console.log(`[seed] Akun super admin (${email}) berhasil dibuat.`);
  }
}

import { KAMUS_KOMPETENSI_DATA } from "../scripts/seed-kamus";

async function main() {
  console.log("[seed] Memperbarui Master Data Kamus Kompetensi (Level 1-5)...");
  for (const item of KAMUS_KOMPETENSI_DATA) {
    await prisma.kompetensi.upsert({
      where: { id: item.id },
      update: {
        kode: item.kode,
        nama: item.nama,
        kategori: item.kategori,
        definisi: item.definisi,
        urutan: item.id,
      },
      create: {
        id: item.id,
        kode: item.kode,
        nama: item.nama,
        kategori: item.kategori,
        definisi: item.definisi,
        urutan: item.id,
      },
    });

    for (const lvl of item.levels) {
      await prisma.kompetensiLevel.upsert({
        where: {
          kompetensiId_level: {
            kompetensiId: item.id,
            level: lvl.level,
          },
        },
        update: {
          namaLevel: lvl.namaLevel,
          deskripsi: lvl.deskripsi,
          indikator: lvl.indikator as unknown as string[],
        },
        create: {
          kompetensiId: item.id,
          level: lvl.level,
          namaLevel: lvl.namaLevel,
          deskripsi: lvl.deskripsi,
          indikator: lvl.indikator as unknown as string[],
        },
      });
    }
  }

  console.log("[seed] Memperbarui Master Data Metode...");
  for (const m of METODE) {
    const { id, ...dataTanpaId } = m;
    await prisma.metode.upsert({
      where: { id },
      update: dataTanpaId,
      create: m,
    });
  }

  console.log("[seed] Memperbarui Metode Kompetensi...");
  for (const [metodeId, sel] of Object.entries(METODE_KOMPETENSI)) {
    for (const s of sel) {
      await prisma.metodeKompetensi.upsert({
        where: { metodeId_kompetensiId: { metodeId: Number(metodeId), kompetensiId: s.kompetensiId } },
        update: { bobot: s.bobot },
        create: { metodeId: Number(metodeId), kompetensiId: s.kompetensiId, bobot: s.bobot },
      });
    }
  }

  console.log("[seed] Memperbarui Pengaturan Aplikasi (App Settings)...");
  for (const s of APP_SETTINGS) {
    await prisma.appSetting.upsert({
      where: { key: s.key },
      update: { value: s.value },
      create: s,
    });
  }

  console.log("[seed] Memproses Akun Super Admin...");
  await bootstrapSuperAdmin();

  console.log("[seed] Seed data master selesai.");
}

main()
  .catch((e) => {
    console.error("[SEED ERROR]", e);
    if (e && typeof e === "object" && "cause" in e) {
      console.error("[SEED CAUSE]", (e as { cause: unknown }).cause);
    }
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
