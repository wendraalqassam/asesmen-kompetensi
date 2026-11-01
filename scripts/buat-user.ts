// Buat/perbarui user dari CLI (dipakai utk admin pertama sebelum ada UI manajemen user).
// Pakai: npm run buat-user -- <email> <password> [role=admin] [nama]
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import argon2 from "argon2";
import { PrismaClient, UserRole } from "../src/generated/prisma/client";

const [email, password, role = "admin", nama] = process.argv.slice(2);

if (!email || !password) {
  console.error("Pakai: npm run buat-user -- <email> <password> [role] [nama]");
  process.exit(1);
}
if (!(role in UserRole)) {
  console.error(`Role tidak dikenal: ${role} (pilihan: ${Object.keys(UserRole).join(", ")})`);
  process.exit(1);
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  const defaultUsername = email.split("@")[0].toLowerCase().replace(/[^a-z0-9_.-]/g, "_");
  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
  const user = await prisma.user.upsert({
    where: { email: email.toLowerCase() },
    update: { passwordHash, role: role as UserRole, isActive: true },
    create: {
      email: email.toLowerCase(),
      username: defaultUsername,
      nama: nama ?? email.split("@")[0],
      passwordHash,
      role: role as UserRole,
    },
  });
  console.log(`User ${user.username} (${user.email}, ${user.role}) siap.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
