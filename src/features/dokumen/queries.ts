import { db } from "@/server/db";

const SERTAKAN_JABATAN = {
  kegiatanJabatan: { select: { namaJabatan: true, kegiatan: { select: { judul: true } } } },
} as const;

export function dokumenMenungguTtd() {
  return db.dokumen.findMany({
    where: { status: "menunggu_ttd" },
    include: SERTAKAN_JABATAN,
    orderBy: { createdAt: "asc" },
  });
}

export function dokumenTertandatangani(kegiatanJabatanId?: string) {
  return db.dokumen.findMany({
    where: { status: "ditandatangani", kegiatanJabatanId },
    include: { ...SERTAKAN_JABATAN, ttd: true },
    orderBy: { createdAt: "desc" },
  });
}

/** Satu dokumen + tanda tangannya (kalau ada) — dipakai route unduh utk cari objectKey mana yg diambil. */
export function dokumenById(id: string) {
  return db.dokumen.findUnique({ where: { id }, include: { ttd: true } });
}

/** Data publik utk halaman /verify/[kode] — tidak memerlukan login. */
export function verifikasiByKode(kode: string) {
  return db.dokumenTtd.findUnique({
    where: { kodeVerifikasi: kode },
    include: {
      dokumen: { include: SERTAKAN_JABATAN },
      ditandatanganiOleh: { select: { nama: true } },
    },
  });
}
