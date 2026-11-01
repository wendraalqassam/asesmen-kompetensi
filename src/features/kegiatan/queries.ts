import { cache } from "react";
import { db } from "@/server/db";
import type { Prisma } from "@/generated/prisma/client";

/** Daftar kegiatan + ringkasan Target Jabatan di dalamnya (jumlah & status). */
export function daftarKegiatan() {
  return db.kegiatan.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      jabatan: { select: { status: true, _count: { select: { peserta: true } } } },
    },
  });
}

export type UrutkanKegiatan = "judul" | "tanggalMulai" | "tanggalSelesai" | "createdAt";

export interface OpsiDaftarKegiatan {
  cari?: string;
  urutkan?: UrutkanKegiatan;
  arah?: "asc" | "desc";
  halaman: number;
  ukuranHalaman?: number;
}

function orderByKegiatan(urutkan: UrutkanKegiatan, arah: "asc" | "desc"): Prisma.KegiatanOrderByWithRelationInput {
  if (urutkan === "tanggalMulai" || urutkan === "tanggalSelesai") return { [urutkan]: { sort: arah, nulls: "last" } };
  return { [urutkan]: arah };
}

/**
 * Versi berpaginasi/bisa dicari/diurutkan dari daftarKegiatan — dipakai
 * halaman daftar Kegiatan Asesmen. Fungsi terpisah (bukan menambah parameter
 * opsional ke daftarKegiatan) supaya pemanggil lama (dashboard, yg butuh
 * SEMUA kegiatan sekaligus) tetap utuh tak berubah.
 */
export async function daftarKegiatanPaged(opsi: OpsiDaftarKegiatan) {
  const { cari, urutkan = "createdAt", arah = "desc", halaman, ukuranHalaman = 10 } = opsi;
  const where: Prisma.KegiatanWhereInput = cari ? { judul: { contains: cari, mode: "insensitive" } } : {};

  const [data, total] = await Promise.all([
    db.kegiatan.findMany({
      where,
      orderBy: orderByKegiatan(urutkan, arah),
      include: { jabatan: { select: { status: true, _count: { select: { peserta: true } } } } },
      skip: (halaman - 1) * ukuranHalaman,
      take: ukuranHalaman,
    }),
    db.kegiatan.count({ where }),
  ]);

  return { data, total, totalHalaman: Math.max(1, Math.ceil(total / ukuranHalaman)) };
}

// cache(): layout dan page halaman yang sama memanggil ini dalam satu request
// (layout utk header, page utk daftar Target Jabatan) — dedup supaya tidak
// query DB dua kali.
export const kegiatanById = cache(async (id: string) => {
  return db.kegiatan.findUnique({
    where: { id },
    include: {
      jabatan: {
        orderBy: { createdAt: "asc" },
        include: { _count: { select: { peserta: true } }, kompetensi: { select: { levelStandar: true } } },
      },
    },
  });
});
