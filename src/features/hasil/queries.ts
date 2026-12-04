import { db } from "@/server/db";
import { hitungHasilPesertaJabatan } from "@/features/hasil/service";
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
  const jabatan = await db.kegiatanJabatan.findUniqueOrThrow({
    where: { id: kegiatanJabatanId },
    select: { id: true, status: true },
  });

  if (jabatan.status === "final") {
    const pesertaList = await db.kegiatanPeserta.findMany({
      where: { kegiatanJabatanId },
      select: {
        id: true,
        peserta: { select: { nama: true } },
        hasil: {
          select: {
            totalSkor: true,
            totalStandar: true,
            jpm: true,
            rekomendasi: true,
            kompetensi: {
              select: {
                capaian: true,
                kompetensi: { select: { kode: true, nama: true, urutan: true } },
              },
            },
          },
        },
      },
      orderBy: { noUrut: "asc" },
    });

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

  const pesertaList = await db.kegiatanPeserta.findMany({
    where: { kegiatanJabatanId },
    select: { id: true, peserta: { select: { nama: true } } },
    orderBy: { noUrut: "asc" },
  });

  const live = await hitungHasilPesertaJabatan(
    kegiatanJabatanId,
    pesertaList.map((kp) => kp.id),
  );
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

export type UrutkanRekap = "nama" | "totalSkor" | "jpm" | "rekomendasi" | "kelengkapan" | `komp:${string}`;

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

export function urutkanBarisRekap(
  rekap: BarisRekap[],
  urutkan: UrutkanRekap = "jpm",
  arah: "asc" | "desc" = "desc",
): BarisRekap[] {
  const dir = arah === "desc" ? -1 : 1;
  return [...rekap].sort((a, b) => {
    if (urutkan === "nama") {
      return a.nama.localeCompare(b.nama, "id") * dir;
    }
    if (urutkan === "rekomendasi") {
      const ra = a.lengkap && a.rekomendasi ? RANK_REKOMENDASI[a.rekomendasi] : -1;
      const rb = b.lengkap && b.rekomendasi ? RANK_REKOMENDASI[b.rekomendasi] : -1;
      if (ra !== rb) return (ra - rb) * dir;
      return a.nama.localeCompare(b.nama, "id");
    }
    if (urutkan === "kelengkapan") {
      const ka = a.lengkap ? 2 : a.perKompetensi.some((k) => k.capaian > 0) ? 1 : 0;
      const kb = b.lengkap ? 2 : b.perKompetensi.some((k) => k.capaian > 0) ? 1 : 0;
      if (ka !== kb) return (ka - kb) * dir;
      return a.nama.localeCompare(b.nama, "id");
    }
    if (urutkan.startsWith("komp:")) {
      const kode = urutkan.slice(5);
      const va = a.perKompetensi.find((k) => k.kode === kode)?.capaian ?? 0;
      const vb = b.perKompetensi.find((k) => k.kode === kode)?.capaian ?? 0;
      if (va !== vb) return (va - vb) * dir;
      return a.nama.localeCompare(b.nama, "id");
    }

    const va = urutkan === "totalSkor" ? a.totalSkor : a.jpm;
    const vb = urutkan === "totalSkor" ? b.totalSkor : b.jpm;
    if (va === null && vb === null) return a.nama.localeCompare(b.nama, "id");
    if (va === null) return 1; // nilai kosong selalu di bawah, apapun arahnya
    if (vb === null) return -1;
    if (va !== vb) return (va - vb) * dir;
    // Tie-breaker: totalSkor lalu nama
    const sa = a.totalSkor ?? 0;
    const sb = b.totalSkor ?? 0;
    if (sa !== sb) return (sa - sb) * dir;
    return a.nama.localeCompare(b.nama, "id");
  });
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

  const urutkan = opsi.urutkan ?? "jpm";
  const arah = opsi.arah ?? "desc";
  hasil = urutkanBarisRekap(hasil, urutkan, arah);

  const total = hasil.length;
  const ukuranHalaman = opsi.ukuranHalaman ?? 10;
  const mulai = (opsi.halaman - 1) * ukuranHalaman;
  return {
    data: hasil.slice(mulai, mulai + ukuranHalaman),
    total,
    totalHalaman: Math.max(1, Math.ceil(total / ukuranHalaman)),
  };
}

export interface ItemGrafikKompetensi {
  kode: string;
  nama: string;
  capaian: number;
  standar: number;
}

export interface PesertaGrafikKompetensi {
  kegiatanPesertaId: string;
  noUrut: number | null;
  nip: string;
  nama: string;
  jabatanSaatIni: string | null;
  totalSkor: number | null;
  totalStandar: number | null;
  jpm: number | null;
  rekomendasi: Rekomendasi | null;
  lengkap: boolean;
  sumber: "final" | "live";
  perKompetensi: ItemGrafikKompetensi[];
}

/**
 * Data grafik kompetensi seluruh peserta dalam satu Target Jabatan:
 * membandingkan capaian tiap kompetensi terhadap level standar kompetensinya.
 * Mengikuti sumber yang sama dengan Rekap Hasil ("final" dari snapshot beku,
 * selain itu "live" dari penilaian yang sudah submitted).
 */
export async function grafikKompetensiJabatan(kegiatanJabatanId: string): Promise<PesertaGrafikKompetensi[]> {
  const jabatan = await db.kegiatanJabatan.findUniqueOrThrow({
    where: { id: kegiatanJabatanId },
    select: { id: true, status: true },
  });

  if (jabatan.status === "final") {
    const [pesertaList, snapshot, kompetensiJabatan] = await Promise.all([
      db.kegiatanPeserta.findMany({
        where: { kegiatanJabatanId },
        select: {
          id: true,
          noUrut: true,
          peserta: { select: { nip: true, nama: true, jabatanSaatIni: true } },
          hasil: {
            select: {
              totalSkor: true,
              totalStandar: true,
              jpm: true,
              rekomendasi: true,
              kompetensi: {
                select: {
                  capaian: true,
                  kompetensi: { select: { kode: true, nama: true, urutan: true } },
                },
              },
            },
          },
        },
        orderBy: [{ noUrut: "asc" }, { peserta: { nama: "asc" } }],
      }),
      db.kegiatanJabatanSnapshot.findUnique({
        where: { kegiatanJabatanId },
        select: { data: true },
      }),
      db.kegiatanJabatanKompetensi.findMany({
        where: { kegiatanJabatanId },
        select: { levelStandar: true, kompetensi: { select: { kode: true } } },
      }),
    ]);

    const standarByKode = new Map<string, number>();
    for (const kj of kompetensiJabatan) {
      standarByKode.set(kj.kompetensi.kode, kj.levelStandar ?? 0);
    }
    const snapData = snapshot?.data as SnapshotKonfigurasiJabatan | undefined;
    if (snapData?.kompetensi) {
      for (const k of snapData.kompetensi) {
        standarByKode.set(k.kode, k.levelStandar ?? 0);
      }
    }

    return pesertaList.map((kp) => ({
      kegiatanPesertaId: kp.id,
      noUrut: kp.noUrut,
      nip: kp.peserta.nip,
      nama: kp.peserta.nama,
      jabatanSaatIni: kp.peserta.jabatanSaatIni,
      totalSkor: kp.hasil ? Number(kp.hasil.totalSkor) : null,
      totalStandar: kp.hasil ? Number(kp.hasil.totalStandar) : null,
      jpm: kp.hasil ? Number(kp.hasil.jpm) : null,
      rekomendasi: (kp.hasil?.rekomendasi as Rekomendasi | undefined) ?? null,
      lengkap: Boolean(kp.hasil),
      sumber: "final",
      perKompetensi:
        kp.hasil?.kompetensi
          .slice()
          .sort((a, b) => a.kompetensi.urutan - b.kompetensi.urutan)
          .map((hk) => ({
            kode: hk.kompetensi.kode,
            nama: hk.kompetensi.nama,
            capaian: Number(hk.capaian),
            standar: standarByKode.get(hk.kompetensi.kode) ?? 0,
          })) ?? [],
    }));
  }

  const pesertaList = await db.kegiatanPeserta.findMany({
    where: { kegiatanJabatanId },
    select: {
      id: true,
      noUrut: true,
      peserta: { select: { nip: true, nama: true, jabatanSaatIni: true } },
    },
    orderBy: [{ noUrut: "asc" }, { peserta: { nama: "asc" } }],
  });

  const live = await hitungHasilPesertaJabatan(
    kegiatanJabatanId,
    pesertaList.map((kp) => kp.id),
  );

  return pesertaList.map((kp, i) => ({
    kegiatanPesertaId: kp.id,
    noUrut: kp.noUrut,
    nip: kp.peserta.nip,
    nama: kp.peserta.nama,
    jabatanSaatIni: kp.peserta.jabatanSaatIni,
    totalSkor: live[i].totalSkor,
    totalStandar: live[i].totalStandar,
    jpm: live[i].jpm,
    rekomendasi: live[i].rekomendasi,
    lengkap: live[i].lengkap,
    sumber: "live",
    perKompetensi: live[i].perKompetensi.map((k) => ({
      kode: k.kode,
      nama: k.nama,
      capaian: k.capaian,
      standar: k.levelStandar,
    })),
  }));
}
