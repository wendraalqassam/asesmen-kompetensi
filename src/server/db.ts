import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  prismaVersion?: number;
};
const SCHEMA_VERSION = 3; // Naikkan versi saat skema Prisma berubah agar instance dev direfresh

export const db =
  (globalForPrisma.prismaVersion === SCHEMA_VERSION ? globalForPrisma.prisma : undefined) ??
  new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
  globalForPrisma.prismaVersion = SCHEMA_VERSION;
}
