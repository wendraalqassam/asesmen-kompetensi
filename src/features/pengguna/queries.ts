import { db } from "@/server/db";

export function daftarPengguna() {
  return db.user.findMany({
    orderBy: [{ role: "asc" }, { nama: "asc" }],
    select: { id: true, nama: true, username: true, email: true, role: true, isActive: true, createdAt: true },
  });
}

export function penggunaById(id: string) {
  return db.user.findUnique({
    where: { id },
    select: { id: true, nama: true, username: true, email: true, role: true, isActive: true },
  });
}
