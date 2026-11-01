import { db } from "@/server/db";

export async function daftarAuditLog(entitas?: string) {
  return db.auditLog.findMany({
    where: entitas ? { entitas } : undefined,
    include: { user: { select: { nama: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
}

export async function daftarEntitasAudit() {
  const rows = await db.auditLog.findMany({ distinct: ["entitas"], select: { entitas: true }, orderBy: { entitas: "asc" } });
  return rows.map((r) => r.entitas);
}
