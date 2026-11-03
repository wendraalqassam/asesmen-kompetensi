import { db } from "@/server/db";
import { hitungHasilPeserta } from "@/features/hasil/service";
import type { Rekomendasi } from "@/features/skoring/hitung";
import type { SnapshotKonfigurasiJabatan } from "@/features/hasil/service";

export interface ArsipKonfigurasiJabatan {
  data: SnapshotKonfigurasiJabatan;
  dibuatPada: Date;
  dibuatOlehNama: string | null;
}

/** Arsip konfigurasi (bobot/kompetensi/metode/skala nilai/roster) Target Jabatan saat difinalisasi terakhir kali. */
export async function arsipKonfigurasiJabatan(kegiatanJabatanId: string): Promise<ArsipKonfigurasiJabatan | null> {
  const snapshot = await db.kegiatanJabatanSnapshot.findUnique({
    where: { kegiatanJabatanId },
    include: { dibuatOleh: true },
  });
  if (!snapshot) return null;
  return {
    data: snapshot.data as unknown as SnapshotKonfigurasiJabatan,
    dibuatPada: snapshot.dibuatPada,
    dibuatOlehNama: snapshot.dibuatOleh?.nama ?? null,
  };
}

export interface BarisRekap {
  kegiatanPesertaId: string;
  nama: string;
  totalSkor: number | null;
  totalStandar: number | null;
  jpm: number | null;
  rekomendasi: Rekomendasi | null;
  perKompetensi: { kode: string; nama: string; capaian: number }[];
  lengkap: boolean;
  /** "final" = snapshot beku (Target Jabatan sudah difinalisasi), "live" = dihitung saat ini. */
  sumber: "final" | "live";
}

/**
 * Rekap seluruh peserta satu Target Jabatan. Target Jabatan berstatus final
 * menampilkan SNAPSHOT (hasil_peserta/hasil_kompetensi) yang tidak berubah
 * lagi; selain itu dihitung live dari penilaian yang sudah submitted.
 */
export async function rekapKegiatanJabatan(kegiatanJabatanId: string): Promise<BarisRekap[]> {
  const jabatan = await db.kegiatanJabatan.findUniqueOrThrow({ where: { id: kegiatanJabatanId } });
  const pesertaList = await db.kegiatanPeserta.findMany({
    where: { kegiatanJabatanId },
    include: {
      peserta: true,
      hasil: { include: { kompetensi: { include: { kompetensi: true } } } },
    },
    orderBy: { noUrut: "asc" },
  });

  if (jabatan.status === "final") {
    return pesertaList.map((kp) => ({
      kegiatanPesertaId: kp.id,
      nama: kp.peserta.nama,
      totalSkor: kp.hasil ? Number(kp.hasil.totalSkor) : null,
      totalStandar: kp.hasil ? Number(kp.hasil.totalStandar) : null,
      jpm: kp.hasil ? Number(kp.hasil.jpm) : null,
      rekomendasi: (kp.hasil?.rekomendasi as Rekomendasi | undefined) ?? null,
      perKompetensi:
        kp.hasil?.kompetensi
          .slice()
          .sort((a, b) => a.kompetensi.urutan - b.kompetensi.urutan)
          .map((hk) => ({
            kode: hk.kompetensi.kode,
            nama: hk.kompetensi.nama,
            capaian: Number(hk.capaian),
          })) ?? [],
      lengkap: Boolean(kp.hasil),
      sumber: "final",
    }));
  }

  const live = await Promise.all(pesertaList.map((kp) => hitungHasilPeserta(kp.id)));
  return pesertaList.map((kp, i) => ({
    kegiatanPesertaId: kp.id,
    nama: kp.peserta.nama,
    totalSkor: live[i].totalSkor,
    totalStandar: live[i].totalStandar,
    jpm: live[i].jpm,
    rekomendasi: live[i].rekomendasi,
    perKompetensi: live[i].perKompetensi.map((k) => ({ kode: k.kode, nama: k.nama, capaian: k.capaian })),
    lengkap: live[i].lengkap,
    sumber: "live",
  }));
}

export type UrutkanRekap = "nama" | "totalSkor" | "jpm" | "rekomendasi";

const RANK_REKOMENDASI: Record<Rekomendasi, number> = {
  KURANG_MEMENUHI_SYARAT: 0,
  MASIH_MEMENUHI_SYARAT: 1,
  MEMENUHI_SYARAT: 2,
};

export interface OpsiFilterRekap {
  cari?: string;
  urutkan?: UrutkanRekap;
  arah?: "asc" | "desc";
  halaman: number;
  ukuranHalaman?: number;
}

/**
 * Filter/urutkan/potong-halaman BarisRekap di memori (bukan lewat Prisma) —
 * karena utk Target Jabatan yang belum final, angkanya cuma ada SETELAH
 * dihitung live (hitungHasilPeserta per peserta), tidak bisa di-ORDER BY di
 * level SQL. rekapKegiatanJabatan sendiri dibiarkan tidak berubah (tetap
 * mengembalikan SEMUA baris) supaya pemanggil yang butuh data utuh (export
 * Excel, Rekap Live Score asesor) tidak ikut terpotong halaman.
 */
export function terapkanFilterRekap(rekap: BarisRekap[], opsi: OpsiFilterRekap) {
  let hasil = rekap;

  if (opsi.cari) {
    const q = opsi.cari.toLowerCase();
    hasil = hasil.filter((r) => r.nama.toLowerCase().includes(q));
  }

  if (opsi.urutkan) {
    const arah = opsi.arah === "desc" ? -1 : 1;
    const { urutkan } = opsi;
    hasil = [...hasil].sort((a, b) => {
      if (urutkan === "nama") return a.nama.localeCompare(b.nama) * arah;
      if (urutkan === "rekomendasi") {
        const ra = a.rekomendasi ? RANK_REKOMENDASI[a.rekomendasi] : -1;
        const rb = b.rekomendasi ? RANK_REKOMENDASI[b.rekomendasi] : -1;
        return (ra - rb) * arah;
      }
      const va = a[urutkan];
      const vb = b[urutkan];
      if (va === null && vb === null) return 0;
      if (va === null) return 1; // nilai kosong selalu di bawah, apapun arahnya
      if (vb === null) return -1;
      return (va - vb) * arah;
    });
  }

  const total = hasil.length;
  const ukuranHalaman = opsi.ukuranHalaman ?? 10;
  const mulai = (opsi.halaman - 1) * ukuranHalaman;
  return {
    data: hasil.slice(mulai, mulai + ukuranHalaman),
    total,
    totalHalaman: Math.max(1, Math.ceil(total / ukuranHalaman)),
  };
}
