import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import argon2 from "argon2";
import { PrismaClient, UserRole } from "../src/generated/prisma/client";

const email = process.argv[2] || process.env.SUPER_ADMIN_EMAIL || "superadmin@jpt.local";
const password = process.argv[3] || process.env.SUPER_ADMIN_PASSWORD || "Admin123!";
const username = process.argv[4] || process.env.SUPER_ADMIN_USERNAME || "superadmin";
const nama = process.env.SUPER_ADMIN_NAMA || "Super Admin";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });

  const existingByEmail = await prisma.user.findUnique({ where: { email: email.toLowerCase() } }).catch(() => null);
  const existingByUsername = await prisma.user.findUnique({ where: { username } }).catch(() => null);

  let user;
  if (existingByEmail) {
    user = await prisma.user.update({
      where: { id: existingByEmail.id },
      data: { nama, username, passwordHash, role: UserRole.super_admin, isActive: true },
    });
  } else if (existingByUsername) {
    user = await prisma.user.update({
      where: { id: existingByUsername.id },
      data: { nama, email: email.toLowerCase(), passwordHash, role: UserRole.super_admin, isActive: true },
    });
  } else {
    user = await prisma.user.create({
      data: { nama, email: email.toLowerCase(), username, passwordHash, role: UserRole.super_admin, isActive: true },
    });
  }

  console.log("========================================");
  console.log("  AKUN SUPER ADMIN BERHASIL DISIAPKAN   ");
  console.log("========================================");
  console.log("  Nama     :", user.nama);
  console.log("  Username :", user.username);
  console.log("  Email    :", user.email);
  console.log("  Password :", password);
  console.log("  Role     :", user.role);
  console.log("========================================");
}

main()
  .catch((e) => {
    console.error("Gagal membuat superadmin:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
