import { db } from "@/server/db";
import type { Prisma } from "@/generated/prisma/client";

export function daftarPesertaKegiatan(kegiatanJabatanId: string) {
  return db.kegiatanPeserta.findMany({
    where: { kegiatanJabatanId },
    include: { peserta: true },
    orderBy: { noUrut: "asc" },
  });
}

/**
 * Daftar peserta ringkas (hanya kolom identitas & kunci dokumen) untuk kebutuhan
 * pencocokan Upload Dokumen Massal tanpa membebani payload RSC.
 */
export function daftarPesertaRingkasJabatan(kegiatanJabatanId: string) {
  return db.kegiatanPeserta.findMany({
    where: { kegiatanJabatanId },
    select: {
      peserta: {
        select: {
          id: true,
          nip: true,
          nama: true,
          jabatanTarget: true,
          drhObjectKey: true,
          saciObjectKey: true,
        },
      },
    },
    orderBy: { noUrut: "asc" },
  });
}

export type UrutkanPeserta = "noUrut" | "nama" | "nip" | "jabatanSaatIni" | "jabatanTarget";

export interface OpsiDaftarPeserta {
  cari?: string;
  urutkan?: UrutkanPeserta;
  arah?: "asc" | "desc";
  halaman: number;
  ukuranHalaman?: number;
}

function orderByPeserta(urutkan: UrutkanPeserta, arah: "asc" | "desc"): Prisma.KegiatanPesertaOrderByWithRelationInput {
  if (urutkan === "noUrut") return { noUrut: arah };
  return { peserta: { [urutkan]: arah } };
}

/**
 * Versi berpaginasi/bisa dicari/diurutkan dari daftarPesertaKegiatan — dipakai
 * tabel Peserta (Ringkasan) & Plotting Asesor. Dibuat fungsi terpisah (bukan
 * menambah parameter opsional ke daftarPesertaKegiatan) supaya pemanggil lama
 * (mis. Input SJT, yg butuh SEMUA baris sekaligus tanpa potong halaman) tetap
 * utuh tak berubah.
 */
export async function daftarPesertaKegiatanPaged(kegiatanJabatanId: string, opsi: OpsiDaftarPeserta) {
  const { cari, urutkan = "noUrut", arah = "asc", halaman, ukuranHalaman = 10 } = opsi;
  const where: Prisma.KegiatanPesertaWhereInput = {
    kegiatanJabatanId,
    ...(cari
      ? {
          peserta: {
            OR: [
              { nama: { contains: cari, mode: "insensitive" } },
              { nip: { contains: cari, mode: "insensitive" } },
            ],
          },
        }
      : {}),
  };

  const [data, total] = await Promise.all([
    db.kegiatanPeserta.findMany({
      where,
      include: { peserta: true },
      orderBy: orderByPeserta(urutkan, arah),
      skip: (halaman - 1) * ukuranHalaman,
      take: ukuranHalaman,
    }),
    db.kegiatanPeserta.count({ where }),
  ]);

  return { data, total, totalHalaman: Math.max(1, Math.ceil(total / ukuranHalaman)) };
}
