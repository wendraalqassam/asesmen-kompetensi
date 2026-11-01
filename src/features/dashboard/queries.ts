import { db } from "@/server/db";
import type { StatusKegiatan } from "@/generated/prisma/client";
import { LABEL_REKOMENDASI, type Rekomendasi } from "@/features/skoring/hitung";

export async function statistikAdmin() {
  const [totalKegiatan, totalPeserta, jabatanBerjalan, totalPengguna] = await Promise.all([
    db.kegiatan.count(),
    db.kegiatanPeserta.count(),
    db.kegiatanJabatan.count({ where: { status: { in: ["persiapan", "berlangsung", "review"] } } }),
    db.user.count({ where: { isActive: true } }),
  ]);
  return { totalKegiatan, totalPeserta, jabatanBerjalan, totalPengguna };
}

const URUTAN_STATUS: StatusKegiatan[] = ["draft", "persiapan", "berlangsung", "review", "final"];
const LABEL_STATUS: Record<StatusKegiatan, string> = {
  draft: "Draf",
  persiapan: "Persiapan",
  berlangsung: "Berlangsung",
  review: "Review",
  final: "Final",
};

/** Jumlah Target Jabatan (lintas semua Kegiatan) per tahap status — utk chart di dashboard admin. */
export async function distribusiStatusJabatan() {
  const rows = await db.kegiatanJabatan.groupBy({ by: ["status"], _count: { _all: true } });
  const peta = new Map(rows.map((r) => [r.status, r._count._all]));
  return URUTAN_STATUS.map((status) => ({ status, label: LABEL_STATUS[status], jumlah: peta.get(status) ?? 0 }));
}

const URUTAN_REKOMENDASI: Rekomendasi[] = ["MEMENUHI_SYARAT", "MASIH_MEMENUHI_SYARAT", "KURANG_MEMENUHI_SYARAT"];

/** Jumlah hasil final (lintas semua Kegiatan) per kategori rekomendasi — utk chart di dashboard admin. */
export async function distribusiRekomendasi() {
  const rows = await db.hasilPeserta.groupBy({ by: ["rekomendasi"], _count: { _all: true } });
  const peta = new Map(rows.map((r) => [r.rekomendasi, r._count._all]));
  return URUTAN_REKOMENDASI.map((rekomendasi) => ({
    rekomendasi,
    label: LABEL_REKOMENDASI[rekomendasi],
    jumlah: peta.get(rekomendasi) ?? 0,
  }));
}
