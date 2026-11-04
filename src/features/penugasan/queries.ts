import { db } from "@/server/db";

export function daftarAsesor() {
  return db.user.findMany({
    where: { role: "asesor", isActive: true },
    orderBy: { nama: "asc" },
    select: { id: true, nama: true, email: true },
  });
}

export function penugasanKegiatan(kegiatanJabatanId: string) {
  return db.penugasanAsesor.findMany({
    where: { kegiatanPeserta: { kegiatanJabatanId } },
    select: { kegiatanPesertaId: true, metodeId: true, asesorId: true, asesor: { select: { nama: true } } },
  });
}

export type UrutkanPlotting = "noUrut" | "nama" | "nip" | "status";
export type StatusPlotting = "sudah" | "belum";

export interface BarisPlotting {
  kegiatanPesertaId: string;
  noUrut: number | null;
  nama: string;
  nip: string;
  /** metodeId -> asesor terpilih saat ini, null kalau belum ditugaskan. */
  asesorPerMetode: Record<number, { id: string; nama: string } | null>;
  status: StatusPlotting;
}

export interface OpsiPlotting {
  cari?: string;
  status?: StatusPlotting;
  urutkan?: UrutkanPlotting;
  arah?: "asc" | "desc";
  halaman: number;
  ukuranHalaman?: number;
}

export interface PesertaPlottingRingkas {
  kegiatanPesertaId: string;
  noUrut: number | null;
  nama: string;
  nip: string;
}

/**
 * Peserta + status plotting-nya (siapa asesor tiap metode, dan apakah SEMUA
 * metode sudah terisi) satu Target Jabatan — dihitung di memori (bukan query
 * Prisma tunggal) krn pencarian ikut mencocokkan nama asesor yang ditugaskan
 * (butuh join manual) dan status "sudah/belum" itu sendiri turunan, bukan
 * kolom asli. Realistis aman krn jumlah peserta per Target Jabatan kecil
 * (sama pola dgn terapkanFilterRekap di features/hasil/queries.ts).
 */
export async function daftarPlottingPaged(
  kegiatanJabatanId: string,
  metodeIds: number[],
  opsi: OpsiPlotting,
): Promise<{ data: BarisPlotting[]; semuaPeserta: PesertaPlottingRingkas[]; total: number; totalHalaman: number }> {
  const [pesertaList, penugasan] = await Promise.all([
    db.kegiatanPeserta.findMany({ where: { kegiatanJabatanId }, include: { peserta: true }, orderBy: { noUrut: "asc" } }),
    penugasanKegiatan(kegiatanJabatanId),
  ]);

  const semuaPeserta: PesertaPlottingRingkas[] = pesertaList.map((kp) => ({
    kegiatanPesertaId: kp.id,
    noUrut: kp.noUrut,
    nama: kp.peserta.nama,
    nip: kp.peserta.nip,
  }));

  const petaPenugasan = new Map<string, { id: string; nama: string }>();
  for (const p of penugasan) petaPenugasan.set(`${p.kegiatanPesertaId}:${p.metodeId}`, { id: p.asesorId, nama: p.asesor.nama });

  let baris: BarisPlotting[] = pesertaList.map((kp) => {
    const asesorPerMetode: Record<number, { id: string; nama: string } | null> = {};
    for (const metodeId of metodeIds) asesorPerMetode[metodeId] = petaPenugasan.get(`${kp.id}:${metodeId}`) ?? null;
    const semuaTerisi = metodeIds.length > 0 && metodeIds.every((m) => asesorPerMetode[m] !== null);
    return {
      kegiatanPesertaId: kp.id,
      noUrut: kp.noUrut,
      nama: kp.peserta.nama,
      nip: kp.peserta.nip,
      asesorPerMetode,
      status: semuaTerisi ? "sudah" : "belum",
    };
  });

  if (opsi.cari) {
    const q = opsi.cari.toLowerCase();
    baris = baris.filter(
      (b) =>
        b.nama.toLowerCase().includes(q) ||
        b.nip.toLowerCase().includes(q) ||
        Object.values(b.asesorPerMetode).some((a) => a?.nama.toLowerCase().includes(q)),
    );
  }
  if (opsi.status) {
    baris = baris.filter((b) => b.status === opsi.status);
  }

  const urutkan = opsi.urutkan ?? "noUrut";
  const arah = opsi.arah === "desc" ? -1 : 1;
  baris = [...baris].sort((a, b) => {
    if (urutkan === "nama") return a.nama.localeCompare(b.nama) * arah;
    if (urutkan === "nip") return a.nip.localeCompare(b.nip) * arah;
    if (urutkan === "status") return (a.status === b.status ? 0 : a.status === "belum" ? -1 : 1) * arah;
    return ((a.noUrut ?? 0) - (b.noUrut ?? 0)) * arah;
  });

  const total = baris.length;
  const ukuranHalaman = opsi.ukuranHalaman ?? 10;
  const mulai = (opsi.halaman - 1) * ukuranHalaman;
  return {
    data: baris.slice(mulai, mulai + ukuranHalaman),
    semuaPeserta,
    total,
    totalHalaman: Math.max(1, Math.ceil(total / ukuranHalaman)),
  };
}
