import { db } from "@/server/db";

/** Daftar Skala Nilai Target Jabatan ini, lengkap jumlah opsi & kompetensi yang memakainya. */
export async function daftarSkalaNilai(kegiatanJabatanId: string) {
  const skala = await db.kegiatanSkalaNilai.findMany({
    where: { kegiatanJabatanId },
    include: {
      opsi: { select: { id: true } },
      kompetensi: { include: { kompetensi: { select: { nama: true } } } },
    },
    orderBy: { nama: "asc" },
  });

  return skala.map((s) => ({
    id: s.id,
    nama: s.nama,
    jumlahOpsi: s.opsi.length,
    kompetensi: s.kompetensi.map((k) => k.kompetensi.nama),
  }));
}

/** Kompetensi simulasi Target Jabatan ini yang belum terpetakan ke Skala Nilai apa pun. */
export async function kompetensiBelumTerpetakan(kegiatanJabatanId: string) {
  const [terpilih, terpetakan] = await Promise.all([
    db.kegiatanJabatanKompetensi.findMany({
      where: { kegiatanJabatanId },
      include: { kompetensi: true },
      orderBy: { kompetensi: { urutan: "asc" } },
    }),
    db.kegiatanKompetensiSkalaNilai.findMany({ where: { kegiatanJabatanId }, select: { kompetensiId: true } }),
  ]);
  const idTerpetakan = new Set(terpetakan.map((t) => t.kompetensiId));
  return terpilih.map((t) => t.kompetensi).filter((k) => !idTerpetakan.has(k.id));
}

/** Skala Nilai satu ini + opsi-nya + kompetensi mana yg terpetakan ke sini. */
export async function detailSkalaNilai(skalaNilaiId: string) {
  const skala = await db.kegiatanSkalaNilai.findUnique({
    where: { id: skalaNilaiId },
    include: {
      opsi: { orderBy: { urutan: "asc" } },
      kompetensi: { select: { kompetensiId: true } },
    },
  });
  if (!skala) return null;
  return { ...skala, kompetensiIds: skala.kompetensi.map((k) => k.kompetensiId) };
}

/** Utk tiap kompetensi simulasi Target Jabatan, skala nilai apa yg saat ini memetakannya (kalau ada) — dipakai form. */
export async function pemetaanKompetensiSkala(kegiatanJabatanId: string) {
  const rows = await db.kegiatanKompetensiSkalaNilai.findMany({
    where: { kegiatanJabatanId },
    include: { skalaNilai: { select: { id: true, nama: true } } },
  });
  return new Map(rows.map((r) => [r.kompetensiId, r.skalaNilai]));
}
