import { db } from "@/server/db";

export async function daftarKamusKompetensi() {
  return db.kompetensi.findMany({
    orderBy: [{ urutan: "asc" }, { id: "asc" }],
    include: {
      levels: {
        orderBy: { level: "asc" },
      },
    },
  });
}

export async function kamusKompetensiById(id: number) {
  return db.kompetensi.findUnique({
    where: { id },
    include: {
      levels: {
        orderBy: { level: "asc" },
      },
    },
  });
}

