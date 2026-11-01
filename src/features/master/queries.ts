import { db } from "@/server/db";

/** Kompetensi master-data (aktif & nonaktif) — dipakai halaman Master utk kelola katalog. */
export function daftarKompetensi() {
  return db.kompetensi.findMany({ orderBy: { urutan: "asc" } });
}

/** Kompetensi AKTIF saja — dipakai sbg pilihan baru (Target Jabatan baru, Kompetensi Simulasi). */
export function daftarKompetensiAktif() {
  return db.kompetensi.findMany({ where: { aktif: true }, orderBy: { urutan: "asc" } });
}

/**
 * Template Skala Nilai default (singleton — kalau ada lebih dari satu baris
 * lama, yang dipakai cuma yang pertama). null = belum diatur, Target Jabatan
 * baru dibuat tanpa Skala Nilai (perilaku sebelum fitur ini ada).
 */
export async function skalaNilaiDefault() {
  return db.skalaNilaiDefault.findFirst({ include: { opsi: { orderBy: { urutan: "asc" } } } });
}

export function daftarMetode() {
  return db.metode.findMany({ orderBy: { urutan: "asc" } });
}

/**
 * Bobot default per kompetensi tiap metode (kamus metode_kompetensi) —
 * dikelompokkan per metodeId, dipakai dialog "Atur Bobot per Kompetensi" di
 * /master. metodeId -> kompetensiId -> bobot; kosong = tidak dicakup.
 */
export async function bobotKompetensiPerMetode() {
  const rows = await db.metodeKompetensi.findMany();
  const perMetode = new Map<number, Record<number, number>>();
  for (const r of rows) {
    const perKompetensi = perMetode.get(r.metodeId) ?? {};
    perKompetensi[r.kompetensiId] = Number(r.bobot);
    perMetode.set(r.metodeId, perKompetensi);
  }
  return perMetode;
}
