import { db } from "@/server/db";

const METODE_SJT = 1;

/** Skor SJT yang sudah tersimpan, per kegiatanPeserta -> { kompetensiId: skor }. */
export async function skorSjtKegiatan(kegiatanJabatanId: string) {
  const rows = await db.penilaian.findMany({
    where: { metodeId: METODE_SJT, kegiatanPeserta: { kegiatanJabatanId } },
    select: { kegiatanPesertaId: true, kompetensiId: true, skor: true },
  });

  const map = new Map<string, Record<number, number>>();
  for (const r of rows) {
    if (!map.has(r.kegiatanPesertaId)) map.set(r.kegiatanPesertaId, {});
    map.get(r.kegiatanPesertaId)![r.kompetensiId] = Number(r.skor);
  }
  return map;
}
