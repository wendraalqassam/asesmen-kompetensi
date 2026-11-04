import { db } from "@/server/db";
import type { Prisma } from "@/generated/prisma/client";

export interface OpsiAuditLog {
  cari?: string;
  entitas?: string;
  aksi?: string;
  userId?: string;
  halaman: number;
  ukuranHalaman?: number;
}

export async function daftarAuditLogPaged(opsi: OpsiAuditLog) {
  const ukuranHalaman = [20, 50, 100].includes(opsi.ukuranHalaman ?? 20)
    ? (opsi.ukuranHalaman ?? 20)
    : 20;
  const halaman = Math.max(1, opsi.halaman);

  const where: Prisma.AuditLogWhereInput = {
    ...(opsi.entitas ? { entitas: opsi.entitas } : {}),
    ...(opsi.aksi ? { aksi: opsi.aksi } : {}),
    ...(opsi.userId ? { userId: opsi.userId } : {}),
    ...(opsi.cari?.trim()
      ? {
          OR: [
            { aksi: { contains: opsi.cari.trim(), mode: "insensitive" } },
            { entitas: { contains: opsi.cari.trim(), mode: "insensitive" } },
            { entitasId: { contains: opsi.cari.trim(), mode: "insensitive" } },
            { user: { nama: { contains: opsi.cari.trim(), mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const [total, data] = await Promise.all([
    db.auditLog.count({ where }),
    db.auditLog.findMany({
      where,
      include: { user: { select: { id: true, nama: true, role: true } } },
      orderBy: { createdAt: "desc" },
      skip: (halaman - 1) * ukuranHalaman,
      take: ukuranHalaman,
    }),
  ]);

  const totalHalaman = Math.max(1, Math.ceil(total / ukuranHalaman));

  return {
    data,
    total,
    halaman,
    ukuranHalaman,
    totalHalaman,
  };
}

export async function opsiFilterAudit() {
  const [entitasRows, aksiRows, userRows] = await Promise.all([
    db.auditLog.findMany({
      distinct: ["entitas"],
      select: { entitas: true },
      orderBy: { entitas: "asc" },
    }),
    db.auditLog.findMany({
      distinct: ["aksi"],
      select: { aksi: true },
      orderBy: { aksi: "asc" },
    }),
    db.user.findMany({
      where: { auditLog: { some: {} } },
      select: { id: true, nama: true },
      orderBy: { nama: "asc" },
    }),
  ]);

  return {
    daftarEntitas: entitasRows.map((r) => r.entitas),
    daftarAksi: aksiRows.map((r) => r.aksi),
    daftarPengguna: userRows,
  };
}
