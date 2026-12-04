import { cache } from "react";
import { db } from "@/server/db";
import type { StatusKegiatan } from "@/generated/prisma/client";
import {
  grafikKompetensiJabatan,
  rekapKegiatanJabatan,
  type BarisRekap,
  type PesertaGrafikKompetensi,
} from "@/features/hasil/queries";

/**
 * Tugas (peserta+metode) milik seorang asesor, lengkap dengan progres
 * pengerjaan (draf/selesai) dihitung dari baris penilaian yang sudah ada.
 * Target Jabatan yang masih draft/persiapan SENGAJA tidak ikut muncul —
 * plotting boleh disiapkan admin lebih awal, tapi asesor baru melihatnya
 * begitu asesmen benar-benar dibuka (status "berlangsung"), bukan otomatis
 * begitu diplot. Setelah berlangsung, tugas tetap terlihat seterusnya
 * (termasuk saat review/final) sbg riwayat.
 */
export async function tugasAsesor(asesorId: string) {
  const penugasan = await db.penugasanAsesor.findMany({
    where: { asesorId, kegiatanPeserta: { kegiatanJabatan: { status: { notIn: ["draft", "persiapan", "final"] } } } },
    include: {
      metode: true,
      kegiatanPeserta: {
        include: {
          peserta: true,
          kegiatanJabatan: { include: { kegiatan: true } },
        },
      },
    },
    orderBy: [
      { kegiatanPeserta: { kegiatanJabatan: { createdAt: "desc" } } },
      { kegiatanPeserta: { noUrut: "asc" } },
      { metode: { urutan: "asc" } },
    ],
  });
  if (penugasan.length === 0) return [];

  const kegiatanPesertaIds = penugasan.map((p) => p.kegiatanPesertaId);
  const [semuaPenilaian, cakupanSemua] = await Promise.all([
    db.penilaian.findMany({
      where: { kegiatanPesertaId: { in: kegiatanPesertaIds } },
      select: { kegiatanPesertaId: true, metodeId: true, status: true },
    }),
    db.kegiatanJabatanMetodeKompetensi.findMany({
      where: { kegiatanJabatanId: { in: penugasan.map((p) => p.kegiatanPeserta.kegiatanJabatanId) } },
      select: { kegiatanJabatanId: true, metodeId: true },
    }),
  ]);

  return penugasan.map((p) => {
    const milikTugas = semuaPenilaian.filter(
      (n) => n.kegiatanPesertaId === p.kegiatanPesertaId && n.metodeId === p.metodeId,
    );
    // Kompetensi relevan = cakupan metode ini yang dikonfigurasi khusus utk
    // Target Jabatan ini (kegiatan_jabatan_metode_kompetensi, bab 1.6).
    const totalKompetensi = cakupanSemua.filter(
      (c) => c.kegiatanJabatanId === p.kegiatanPeserta.kegiatanJabatanId && c.metodeId === p.metodeId,
    ).length;
    const submitted = milikTugas.filter((n) => n.status === "submitted").length;
    const statusPengerjaan: "belum" | "draft" | "selesai" =
      totalKompetensi > 0 && submitted === totalKompetensi ? "selesai" : milikTugas.length > 0 ? "draft" : "belum";
    return { ...p, statusPengerjaan, progres: `${milikTugas.length}/${totalKompetensi}` };
  });
}

export interface BarisTugasMetode {
  id: string; // penugasanId
  noUrut: number | null;
  nama: string;
  nip: string;
  progres: string;
  status: "belum" | "draft" | "selesai";
}

export interface OpsiTugasMetode {
  cari?: string;
  halaman: number;
  ukuranHalaman?: number;
}

/**
 * Konteks (judul Kegiatan, nama+status Target Jabatan, nama Metode) untuk
 * header halaman daftar peserta per Simulasi — lihat tugasAsesorPerMetode.
 */
export async function konteksTugasMetode(kegiatanJabatanId: string, metodeId: number) {
  const [kegiatanJabatan, metode] = await Promise.all([
    db.kegiatanJabatan.findUnique({
      where: { id: kegiatanJabatanId },
      include: { kegiatan: { select: { id: true, judul: true } } },
    }),
    db.metode.findUnique({ where: { id: metodeId } }),
  ]);
  if (!kegiatanJabatan || !metode) return null;
  return { kegiatanJabatan, metode };
}

/**
 * Tugas (peserta) milik seorang asesor, DIPERSEMPIT ke satu Target Jabatan +
 * satu Simulasi (metode), dengan pencarian nama & paginasi — versi "halaman
 * penuh" dari treeview-penilaian.tsx supaya Target Jabatan dengan peserta
 * banyak tidak nge-expand ratusan baris inline di satu halaman (lihat
 * app/(dashboard)/penilaian/jabatan/[kegiatanJabatanId]/metode/[metodeId]).
 * Filter di level Prisma (bukan in-memory) karena di sini murni kesamaan
 * (asesorId/kegiatanJabatanId/metodeId) + LIKE nama, semuanya bisa diindeks.
 */
export async function tugasAsesorPerMetode(
  asesorId: string,
  kegiatanJabatanId: string,
  metodeId: number,
  opsi: OpsiTugasMetode,
): Promise<{ data: BarisTugasMetode[]; total: number; totalHalaman: number }> {
  const where = {
    asesorId,
    metodeId,
    kegiatanPeserta: {
      kegiatanJabatanId,
      ...(opsi.cari ? { peserta: { nama: { contains: opsi.cari, mode: "insensitive" as const } } } : {}),
    },
  };
  const ukuranHalaman = opsi.ukuranHalaman ?? 20;

  const [total, penugasan, totalKompetensi] = await Promise.all([
    db.penugasanAsesor.count({ where }),
    db.penugasanAsesor.findMany({
      where,
      include: { kegiatanPeserta: { include: { peserta: true } } },
      orderBy: [{ kegiatanPeserta: { noUrut: "asc" } }, { kegiatanPeserta: { peserta: { nama: "asc" } } }],
      skip: (opsi.halaman - 1) * ukuranHalaman,
      take: ukuranHalaman,
    }),
    db.kegiatanJabatanMetodeKompetensi.count({ where: { kegiatanJabatanId, metodeId } }),
  ]);

  const kegiatanPesertaIds = penugasan.map((p) => p.kegiatanPesertaId);
  const semuaPenilaian =
    kegiatanPesertaIds.length === 0
      ? []
      : await db.penilaian.findMany({
          where: { kegiatanPesertaId: { in: kegiatanPesertaIds }, metodeId },
          select: { kegiatanPesertaId: true, status: true },
        });

  const data = penugasan.map((p): BarisTugasMetode => {
    const milikTugas = semuaPenilaian.filter((n) => n.kegiatanPesertaId === p.kegiatanPesertaId);
    const submitted = milikTugas.filter((n) => n.status === "submitted").length;
    const status: BarisTugasMetode["status"] =
      totalKompetensi > 0 && submitted === totalKompetensi ? "selesai" : milikTugas.length > 0 ? "draft" : "belum";
    return {
      id: p.id,
      noUrut: p.kegiatanPeserta.noUrut,
      nama: p.kegiatanPeserta.peserta.nama,
      nip: p.kegiatanPeserta.peserta.nip,
      progres: `${milikTugas.length}/${totalKompetensi}`,
      status,
    };
  });

  return { data, total, totalHalaman: Math.max(1, Math.ceil(total / ukuranHalaman)) };
}

/**
 * Target Jabatan yang SEDANG BERLANGSUNG dan punya minimal satu tugas
 * (PenugasanAsesor) untuk asesor ini — dipakai halaman Rekap Live Score,
 * satu kartu per Target Jabatan. "Live" secara definisi cuma relevan
 * selagi asesmen berjalan — Target Jabatan yang sudah final ditampilkan di
 * Rekap Hasil resmi (admin/pimpinan), bukan di sini, supaya tidak dikira
 * angka yang masih bisa berubah. Asesor melihat live score SEMUA peserta
 * di jabatan itu (bukan cuma peserta yang jadi tugasnya sendiri), supaya
 * bisa memantau progres batch asesmen secara keseluruhan.
 */
export async function jabatanTerlibatAsesor(asesorId: string) {
  const penugasan = await db.penugasanAsesor.findMany({
    where: { asesorId, kegiatanPeserta: { kegiatanJabatan: { status: { notIn: ["draft", "persiapan", "final"] } } } },
    select: {
      kegiatanPeserta: {
        select: {
          kegiatanJabatan: {
            select: {
              id: true,
              namaJabatan: true,
              status: true,
              kegiatan: { select: { id: true, judul: true } },
            },
          },
        },
      },
    },
    distinct: ["kegiatanPesertaId"],
  });

  const dedup = new Map<string, (typeof penugasan)[number]["kegiatanPeserta"]["kegiatanJabatan"]>();
  for (const p of penugasan) {
    const kj = p.kegiatanPeserta.kegiatanJabatan;
    if (!dedup.has(kj.id)) dedup.set(kj.id, kj);
  }
  return [...dedup.values()];
}

export interface RekapLiveScoreJabatanItem {
  jabatan: {
    id: string;
    namaJabatan: string;
    levelStandar: number | null;
    status: string;
  };
  rekap: BarisRekap[];
  /** Daftar peserta beserta capaian vs standar utk tab Grafik Kompetensi (utk asesor: khusus peserta yg ditugaskan kepadanya). */
  grafikPeserta: PesertaGrafikKompetensi[];
  totalPeserta: number;
  totalLengkap: number;
}

export interface HasilLiveScoreKegiatan {
  kegiatan: {
    id: string;
    judul: string;
    tujuan?: string | null;
  };
  daftarRekap: RekapLiveScoreJabatanItem[];
}

/**
 * Rekap Live Score untuk satu kegiatan spesifik.
 * Mengambil seluruh Target Jabatan yang aktif (berlangsung/review/final)
 * dan menghitung live score untuk seluruh pesertanya.
 */
export async function liveScoreKegiatan(
  kegiatanId: string,
  asesorId: string | null,
  role?: string,
): Promise<HasilLiveScoreKegiatan | null> {
  const isSuperOrAdmin = role === "admin" || role === "super_admin";

  const kegiatan = await db.kegiatan.findUnique({
    where: { id: kegiatanId },
    select: { id: true, judul: true, tujuan: true },
  });
  if (!kegiatan) return null;

  const statusTerkecualikan: StatusKegiatan[] = isSuperOrAdmin
    ? ["draft", "persiapan"]
    : ["draft", "persiapan", "final"];
  const whereJabatan = {
    kegiatanId,
    status: { notIn: statusTerkecualikan },
    ...(isSuperOrAdmin || !asesorId
      ? {}
      : {
          peserta: {
            some: {
              penugasan: {
                some: { asesorId },
              },
            },
          },
        }),
  };

  const jabatanList = await db.kegiatanJabatan.findMany({
    where: whereJabatan,
    select: {
      id: true,
      namaJabatan: true,
      levelStandar: true,
      status: true,
    },
    orderBy: { createdAt: "asc" },
  });

  if (jabatanList.length === 0 && !isSuperOrAdmin) {
    return null;
  }

  const daftarRekap: RekapLiveScoreJabatanItem[] = await Promise.all(
    jabatanList.map(async (jabatan) => {
      const [rekap, grafikSemua, penugasanAsesor] = await Promise.all([
        rekapKegiatanJabatan(jabatan.id),
        grafikKompetensiJabatan(jabatan.id),
        !isSuperOrAdmin && asesorId
          ? db.penugasanAsesor.findMany({
              where: {
                asesorId,
                kegiatanPeserta: { kegiatanJabatanId: jabatan.id },
              },
              select: { kegiatanPesertaId: true },
              distinct: ["kegiatanPesertaId"],
            })
          : Promise.resolve(null),
      ]);

      const grafikPeserta =
        penugasanAsesor !== null
          ? grafikSemua.filter((p) =>
              penugasanAsesor.some((t) => t.kegiatanPesertaId === p.kegiatanPesertaId),
            )
          : grafikSemua;

      const totalPeserta = rekap.length;
      const totalLengkap = rekap.filter((r) => r.lengkap).length;
      return {
        jabatan,
        rekap,
        grafikPeserta,
        totalPeserta,
        totalLengkap,
      };
    }),
  );

  return {
    kegiatan,
    daftarRekap,
  };
}

/** Konteks lengkap satu tugas untuk halaman form penilaian. */
export async function detailPenugasan(penugasanId: string) {
  const penugasan = await db.penugasanAsesor.findUnique({
    where: { id: penugasanId },
    include: {
      metode: true,
      kegiatanPeserta: {
        include: {
          peserta: true,
          kegiatanJabatan: { include: { kegiatan: true } },
        },
      },
    },
  });
  if (!penugasan) return null;

  // Kompetensi relevan = cakupan metode ini yang dikonfigurasi khusus utk
  // Target Jabatan ini (kegiatan_jabatan_metode_kompetensi, bab 1.6).
  const cakupan = await db.kegiatanJabatanMetodeKompetensi.findMany({
    where: { kegiatanJabatanId: penugasan.kegiatanPeserta.kegiatanJabatanId, metodeId: penugasan.metodeId },
    include: { kompetensi: true },
  });
  const kompetensiList = cakupan.map((c) => c.kompetensi).sort((a, b) => a.urutan - b.urutan);

  const [penilaianExisting, pemetaan] = await Promise.all([
    db.penilaian.findMany({
      where: { kegiatanPesertaId: penugasan.kegiatanPesertaId, metodeId: penugasan.metodeId },
    }),
    db.kegiatanKompetensiSkalaNilai.findMany({
      where: {
        kegiatanJabatanId: penugasan.kegiatanPeserta.kegiatanJabatanId,
        kompetensiId: { in: kompetensiList.map((k) => k.id) },
      },
      include: { skalaNilai: { include: { opsi: { orderBy: { urutan: "asc" } } } } },
    }),
  ]);

  const opsiNilaiSemua = pemetaan.flatMap((p) =>
    p.skalaNilai.opsi.map((o) => ({
      id: o.id,
      label: o.label,
      skor: Number(o.skor),
      urutan: o.urutan,
      kompetensiId: p.kompetensiId,
    })),
  );

  return { penugasan, kompetensiList, penilaianExisting, opsiNilaiSemua };
}

export interface InfoKegiatanAsesor {
  id: string;
  judul: string;
  totalTugas: number;
}

/**
 * Daftar Kegiatan unik yang diikuti seorang asesor melalui penugasan asesor.
 * Digunakan untuk navigasi tree sidebar Asesor dan kartu kegiatan.
 * Dibungkus React cache() agar tidak dijalankan ganda antara DashboardLayout dan halaman anak.
 */
export const daftarKegiatanAsesor = cache(
  async (asesorId: string, role?: string): Promise<InfoKegiatanAsesor[]> => {
    const isSuperOrAdmin = role === "admin" || role === "super_admin";

    if (isSuperOrAdmin) {
      const [semuaKegiatan, jabatanCounts] = await Promise.all([
        db.kegiatan.findMany({
          select: { id: true, judul: true, createdAt: true },
          orderBy: { createdAt: "desc" },
        }),
        db.kegiatanJabatan.findMany({
          select: {
            kegiatanId: true,
            peserta: {
              select: {
                _count: { select: { penugasan: true } },
              },
            },
          },
        }),
      ]);

      const totalPerKegiatan = new Map<string, number>();
      for (const kj of jabatanCounts) {
        let sum = totalPerKegiatan.get(kj.kegiatanId) ?? 0;
        for (const kp of kj.peserta) {
          sum += kp._count.penugasan;
        }
        totalPerKegiatan.set(kj.kegiatanId, sum);
      }

      return semuaKegiatan.map((s) => ({
        id: s.id,
        judul: s.judul,
        totalTugas: totalPerKegiatan.get(s.id) ?? 0,
      }));
    }

    const penugasan = await db.penugasanAsesor.findMany({
      where: {
        asesorId,
        kegiatanPeserta: {
          kegiatanJabatan: {
            status: { notIn: ["draft", "persiapan", "final"] },
          },
        },
      },
      select: {
        kegiatanPeserta: {
          select: {
            kegiatanJabatan: {
              select: {
                kegiatanId: true,
              },
            },
          },
        },
      },
    });

    if (penugasan.length === 0) return [];

    const totalPerKegiatan = new Map<string, number>();
    for (const p of penugasan) {
      const kId = p.kegiatanPeserta.kegiatanJabatan.kegiatanId;
      totalPerKegiatan.set(kId, (totalPerKegiatan.get(kId) ?? 0) + 1);
    }

    const kegiatanRows = await db.kegiatan.findMany({
      where: { id: { in: [...totalPerKegiatan.keys()] } },
      select: { id: true, judul: true },
      orderBy: { createdAt: "desc" },
    });

    return kegiatanRows.map((k) => ({
      id: k.id,
      judul: k.judul,
      totalTugas: totalPerKegiatan.get(k.id) ?? 0,
    }));
  },
);

export interface MetodePesertaTugas {
  penugasanId: string;
  metodeId: number;
  namaMetode: string;
  statusPengerjaan: "belum" | "draft" | "selesai";
  progres: string;
  submitted: number;
  totalKompetensi: number;
}

export interface PesertaTugasKegiatan {
  kegiatanPesertaId: string;
  noUrut: number | null;
  pesertaId: string;
  namaPeserta: string;
  nipPeserta: string;
  instansiPeserta?: string | null;
  jabatanId: string;
  namaJabatan: string;
  levelStandar: number | null;
  statusJabatan: string;
  metodeList: MetodePesertaTugas[];
  statusPengerjaan: "belum" | "draft" | "selesai";
  totalMetode: number;
  metodeSelesai: number;
}

export interface HasilTugasAsesorKegiatan {
  kegiatan: { id: string; judul: string; tujuan?: string | null };
  daftarJabatan: { id: string; nama: string; status: string }[];
  daftarMetode: { id: number; nama: string }[];
  peserta: PesertaTugasKegiatan[];
}

/**
 * Seluruh tugas peserta dalam satu Kegiatan untuk asesor yang login.
 * Menghasilkan daftar unik per peserta lengkap dengan metode simulasi yang ditugaskan,
 * siap difilter di sisi client/tabel.
 */
export async function tugasAsesorKegiatan(
  asesorId: string | null,
  kegiatanId: string,
  role?: string,
): Promise<HasilTugasAsesorKegiatan | null> {
  const kegiatan = await db.kegiatan.findUnique({
    where: { id: kegiatanId },
    select: { id: true, judul: true, tujuan: true },
  });
  if (!kegiatan) return null;

  const isSuperOrAdmin = role === "admin" || role === "super_admin";

  const selectPenugasan = {
    id: true,
    kegiatanPesertaId: true,
    metodeId: true,
    metode: {
      select: { id: true, nama: true },
    },
    kegiatanPeserta: {
      select: {
        id: true,
        noUrut: true,
        pesertaId: true,
        kegiatanJabatanId: true,
        peserta: {
          select: {
            nama: true,
            nip: true,
            unitKerja: true,
            unitOrganisasiInduk: true,
          },
        },
        kegiatanJabatan: {
          select: {
            id: true,
            namaJabatan: true,
            levelStandar: true,
            status: true,
          },
        },
      },
    },
  } as const;

  let penugasan = await db.penugasanAsesor.findMany({
    where: {
      ...(isSuperOrAdmin || !asesorId ? {} : { asesorId }),
      kegiatanPeserta: {
        kegiatanJabatan: {
          kegiatanId,
          ...(isSuperOrAdmin ? {} : { status: { notIn: ["draft", "persiapan", "final"] } }),
        },
      },
    },
    select: selectPenugasan,
    orderBy: [
      { kegiatanPeserta: { kegiatanJabatan: { namaJabatan: "asc" } } },
      { kegiatanPeserta: { noUrut: "asc" } },
      { kegiatanPeserta: { peserta: { nama: "asc" } } },
      { metode: { urutan: "asc" } },
    ],
  });

  // Jika admin belum diplot sendiri, fallback tampilkan semua penugasan kegiatan ini untuk pengujian
  if (isSuperOrAdmin && penugasan.length === 0) {
    penugasan = await db.penugasanAsesor.findMany({
      where: {
        kegiatanPeserta: {
          kegiatanJabatan: {
            kegiatanId,
          },
        },
      },
      select: selectPenugasan,
      orderBy: [
        { kegiatanPeserta: { kegiatanJabatan: { namaJabatan: "asc" } } },
        { kegiatanPeserta: { noUrut: "asc" } },
        { kegiatanPeserta: { peserta: { nama: "asc" } } },
        { metode: { urutan: "asc" } },
      ],
    });
  }

  if (penugasan.length === 0) {
    if (!isSuperOrAdmin) return null;
    return {
      kegiatan,
      daftarJabatan: [],
      daftarMetode: [],
      peserta: [],
    };
  }

  const kegiatanPesertaIds = [...new Set(penugasan.map((p) => p.kegiatanPesertaId))];
  const kegiatanJabatanIds = [...new Set(penugasan.map((p) => p.kegiatanPeserta.kegiatanJabatanId))];
  const [semuaPenilaian, cakupanSemua] = await Promise.all([
    db.penilaian.findMany({
      where: {
        kegiatanPesertaId: { in: kegiatanPesertaIds },
      },
      select: { kegiatanPesertaId: true, metodeId: true, status: true },
    }),
    db.kegiatanJabatanMetodeKompetensi.findMany({
      where: { kegiatanJabatanId: { in: kegiatanJabatanIds } },
      select: { kegiatanJabatanId: true, metodeId: true },
    }),
  ]);

  // Pre-compute map untuk lookup O(1)
  const penilaianCountMap = new Map<string, { total: number; submitted: number }>();
  for (const n of semuaPenilaian) {
    const key = `${n.kegiatanPesertaId}:${n.metodeId}`;
    const entry = penilaianCountMap.get(key) ?? { total: 0, submitted: 0 };
    entry.total += 1;
    if (n.status === "submitted") entry.submitted += 1;
    penilaianCountMap.set(key, entry);
  }

  const cakupanCountMap = new Map<string, number>();
  for (const c of cakupanSemua) {
    const key = `${c.kegiatanJabatanId}:${c.metodeId}`;
    cakupanCountMap.set(key, (cakupanCountMap.get(key) ?? 0) + 1);
  }

  const daftarJabatanMap = new Map<string, { id: string; nama: string; status: string }>();
  const daftarMetodeMap = new Map<number, string>();
  const pesertaMap = new Map<string, PesertaTugasKegiatan>();

  for (const p of penugasan) {
    const kpId = p.kegiatanPesertaId;
    const kj = p.kegiatanPeserta.kegiatanJabatan;
    daftarJabatanMap.set(kj.id, { id: kj.id, nama: kj.namaJabatan, status: kj.status });
    daftarMetodeMap.set(p.metodeId, p.metode.nama);

    const pStat = penilaianCountMap.get(`${kpId}:${p.metodeId}`) ?? { total: 0, submitted: 0 };
    const totalKompetensi = cakupanCountMap.get(`${kj.id}:${p.metodeId}`) ?? 0;
    const submitted = pStat.submitted;
    const statusPengerjaan: "belum" | "draft" | "selesai" =
      totalKompetensi > 0 && submitted === totalKompetensi ? "selesai" : pStat.total > 0 ? "draft" : "belum";

    const metodeItem: MetodePesertaTugas = {
      penugasanId: p.id,
      metodeId: p.metodeId,
      namaMetode: p.metode.nama,
      statusPengerjaan,
      progres: `${pStat.total}/${totalKompetensi}`,
      submitted,
      totalKompetensi,
    };

    let item = pesertaMap.get(kpId);
    if (!item) {
      item = {
        kegiatanPesertaId: kpId,
        noUrut: p.kegiatanPeserta.noUrut,
        pesertaId: p.kegiatanPeserta.pesertaId,
        namaPeserta: p.kegiatanPeserta.peserta.nama,
        nipPeserta: p.kegiatanPeserta.peserta.nip,
        instansiPeserta: p.kegiatanPeserta.peserta.unitKerja ?? p.kegiatanPeserta.peserta.unitOrganisasiInduk,
        jabatanId: kj.id,
        namaJabatan: kj.namaJabatan,
        levelStandar: kj.levelStandar,
        statusJabatan: kj.status,
        metodeList: [],
        statusPengerjaan: "belum",
        totalMetode: 0,
        metodeSelesai: 0,
      };
      pesertaMap.set(kpId, item);
    }
    item.metodeList.push(metodeItem);
  }

  // Hitung status agregat peserta dari seluruh metode yang di-plot ke asesor
  for (const item of pesertaMap.values()) {
    item.totalMetode = item.metodeList.length;
    item.metodeSelesai = item.metodeList.filter((m) => m.statusPengerjaan === "selesai").length;
    const adaDraft = item.metodeList.some(
      (m) => m.statusPengerjaan === "draft" || m.statusPengerjaan === "selesai",
    );

    if (item.totalMetode > 0 && item.metodeSelesai === item.totalMetode) {
      item.statusPengerjaan = "selesai";
    } else if (adaDraft) {
      item.statusPengerjaan = "draft";
    } else {
      item.statusPengerjaan = "belum";
    }
  }

  return {
    kegiatan,
    daftarJabatan: [...daftarJabatanMap.values()],
    daftarMetode: [...daftarMetodeMap.entries()].map(([id, nama]) => ({ id, nama })),
    peserta: [...pesertaMap.values()],
  };
}

export interface DetailMetodePenilaian {
  penugasanId: string;
  metode: { id: number; nama: string; kode: string };
  statusPengerjaan: "belum" | "draft" | "selesai";
  sudahSubmit: boolean;
  progres: string;
  kompetensiList: { id: number; kode: string; nama: string }[];
  penilaianExisting: {
    kompetensiId: number;
    evidence: string | null;
    indikator: string | null;
    skalaNilaiOpsiId: string | null;
    skor: string;
    status: "draft" | "submitted";
  }[];
  opsiNilaiSemua: {
    id: string;
    label: string;
    skor: number;
    kompetensiId: number;
  }[];
}

export interface HasilDetailPenilaianPeserta {
  kegiatanPeserta: {
    id: string;
    noUrut: number | null;
    peserta: {
      id: string;
      nama: string;
      nip: string;
      jabatanSaatIni: string | null;
      jabatanTarget: string | null;
      unitKerja: string | null;
      unitOrganisasiInduk: string | null;
      pangkatGolongan: string | null;
      pendidikanTerakhir: string | null;
      jenisKelamin: string | null;
      instansi: string | null;
      drhObjectKey: string | null;
      drhNamaFile: string | null;
      saciObjectKey: string | null;
      saciNamaFile: string | null;
    };
    kegiatanJabatan: {
      id: string;
      namaJabatan: string;
      levelStandar: number | null;
      status: string;
      kegiatanId: string;
      kegiatan: { id: string; judul: string; tujuan?: string | null };
    };
  };
  metodeList: DetailMetodePenilaian[];
  bisaInput: boolean;
}

/**
 * Mengambil detail seluruh simulasi/metode yang ditugaskan kepada asesor
 * untuk satu peserta tertentu (kegiatanPesertaId).
 */
export async function detailPenilaianPeserta(
  kegiatanPesertaId: string,
  asesorId: string | null,
  role?: string,
): Promise<HasilDetailPenilaianPeserta | null> {
  const isSuperOrAdmin = role === "admin" || role === "super_admin";

  const kp = await db.kegiatanPeserta.findUnique({
    where: { id: kegiatanPesertaId },
    include: {
      peserta: true,
      kegiatanJabatan: {
        include: {
          kegiatan: { select: { id: true, judul: true, tujuan: true } },
        },
      },
      penugasan: {
        where: isSuperOrAdmin || !asesorId ? undefined : { asesorId },
        include: { metode: true },
        orderBy: { metode: { urutan: "asc" } },
      },
    },
  });

  if (!kp) return null;
  if (
    !isSuperOrAdmin &&
    (kp.kegiatanJabatan.status === "final" ||
      kp.kegiatanJabatan.status === "draft" ||
      kp.kegiatanJabatan.status === "persiapan")
  ) {
    return null;
  }

  let penugasanList = kp.penugasan;
  if (isSuperOrAdmin && penugasanList.length === 0) {
    penugasanList = await db.penugasanAsesor.findMany({
      where: { kegiatanPesertaId },
      include: { metode: true },
      orderBy: { metode: { urutan: "asc" } },
    });
  }

  if (penugasanList.length === 0 && !isSuperOrAdmin) return null;

  const metodeIds = penugasanList.map((p) => p.metodeId);

  const [cakupan, semuaPenilaian, pemetaan] = await Promise.all([
    db.kegiatanJabatanMetodeKompetensi.findMany({
      where: {
        kegiatanJabatanId: kp.kegiatanJabatanId,
        metodeId: { in: metodeIds },
      },
      select: {
        metodeId: true,
        kompetensi: {
          select: { id: true, kode: true, nama: true, urutan: true },
        },
      },
    }),
    db.penilaian.findMany({
      where: {
        kegiatanPesertaId,
        metodeId: { in: metodeIds },
      },
      select: {
        metodeId: true,
        kompetensiId: true,
        evidence: true,
        indikator: true,
        skalaNilaiOpsiId: true,
        skor: true,
        status: true,
      },
    }),
    db.kegiatanKompetensiSkalaNilai.findMany({
      where: {
        kegiatanJabatanId: kp.kegiatanJabatanId,
      },
      select: {
        kompetensiId: true,
        skalaNilai: {
          select: {
            opsi: {
              select: { id: true, label: true, skor: true, urutan: true },
              orderBy: { urutan: "asc" },
            },
          },
        },
      },
    }),
  ]);

  const opsiNilaiSemua = pemetaan.flatMap((p) =>
    p.skalaNilai.opsi.map((o) => ({
      id: o.id,
      label: o.label,
      skor: Number(o.skor),
      urutan: o.urutan,
      kompetensiId: p.kompetensiId,
    })),
  );

  const statusJabatan = kp.kegiatanJabatan.status;
  const bisaInput = statusJabatan === "berlangsung" || (isSuperOrAdmin && statusJabatan === "review");

  const metodeList: DetailMetodePenilaian[] = penugasanList.map((p) => {
    const cakupanMetode = cakupan
      .filter((c) => c.metodeId === p.metodeId)
      .map((c) => c.kompetensi)
      .sort((a, b) => a.urutan - b.urutan);

    const kompetensiIds = cakupanMetode.map((k) => k.id);

    const penilaianMetode = semuaPenilaian.filter((n) => n.metodeId === p.metodeId);
    const submitted = penilaianMetode.filter((n) => n.status === "submitted").length;
    const sudahSubmit = cakupanMetode.length > 0 && submitted === cakupanMetode.length;
    const statusPengerjaan: "belum" | "draft" | "selesai" =
      sudahSubmit ? "selesai" : penilaianMetode.length > 0 ? "draft" : "belum";

    return {
      penugasanId: p.id,
      metode: {
        id: p.metode.id,
        nama: p.metode.nama,
        kode: p.metode.kode,
      },
      statusPengerjaan,
      sudahSubmit,
      progres: `${penilaianMetode.length}/${cakupanMetode.length}`,
      kompetensiList: cakupanMetode.map((k) => ({
        id: k.id,
        kode: k.kode,
        nama: k.nama,
      })),
      penilaianExisting: penilaianMetode.map((n) => ({
        kompetensiId: n.kompetensiId,
        evidence: n.evidence,
        indikator: n.indikator,
        skalaNilaiOpsiId: n.skalaNilaiOpsiId,
        skor: n.skor ? n.skor.toString() : "0",
        status: n.status,
      })),
      opsiNilaiSemua: opsiNilaiSemua.filter((o) => kompetensiIds.includes(o.kompetensiId)),
    };
  });

  return {
    kegiatanPeserta: {
      id: kp.id,
      noUrut: kp.noUrut,
      peserta: {
        id: kp.peserta.id,
        nama: kp.peserta.nama,
        nip: kp.peserta.nip,
        jabatanSaatIni: kp.peserta.jabatanSaatIni,
        jabatanTarget: kp.peserta.jabatanTarget,
        unitKerja: kp.peserta.unitKerja,
        unitOrganisasiInduk: kp.peserta.unitOrganisasiInduk,
        pangkatGolongan: kp.peserta.pangkatGolongan,
        pendidikanTerakhir: kp.peserta.pendidikanTerakhir,
        jenisKelamin: kp.peserta.jenisKelamin,
        instansi: kp.peserta.unitKerja ?? kp.peserta.unitOrganisasiInduk,
        drhObjectKey: kp.peserta.drhObjectKey,
        drhNamaFile: kp.peserta.drhNamaFile,
        saciObjectKey: kp.peserta.saciObjectKey,
        saciNamaFile: kp.peserta.saciNamaFile,
      },
      kegiatanJabatan: {
        id: kp.kegiatanJabatan.id,
        namaJabatan: kp.kegiatanJabatan.namaJabatan,
        levelStandar: kp.kegiatanJabatan.levelStandar,
        status: kp.kegiatanJabatan.status,
        kegiatanId: kp.kegiatanJabatan.kegiatanId,
        kegiatan: kp.kegiatanJabatan.kegiatan,
      },
    },
    metodeList,
    bisaInput,
  };
}

export interface RekapMonitoringAsesor {
  id: string;
  nama: string;
  email: string;
  totalTugas: number;
  selesai: number;
  draft: number;
  belum: number;
}

export interface BarisMonitoringPenugasan {
  penugasanId: string;
  kegiatanPesertaId: string;
  noUrut: number | null;
  namaPeserta: string;
  nipPeserta: string;
  jabatanSaatIni: string | null;
  jabatanId: string;
  namaJabatan: string;
  statusJabatan: string;
  metodeId: number;
  kodeMetode: string;
  namaMetode: string;
  asesorId: string;
  namaAsesor: string;
  emailAsesor: string;
  totalKompetensi: number;
  terisi: number;
  submitted: number;
  statusPengerjaan: "belum" | "draft" | "selesai";
  waktuTerakhir: string | null;
}

export interface HasilMonitoringAsesorKegiatan {
  kegiatan: {
    id: string;
    judul: string;
    tujuan: string | null;
  };
  daftarJabatan: { id: string; namaJabatan: string; status: string }[];
  daftarMetode: { id: number; kode: string; nama: string }[];
  daftarAsesor: RekapMonitoringAsesor[];
  barisPenugasan: BarisMonitoringPenugasan[];
}

/**
 * Mengambil data monitoring progres penilaian seluruh asesor pada satu Kegiatan (khusus Admin).
 * Menampilkan seluruh penugasan asesor beserta status pengerjaan per peserta & metode simulasi.
 */
export async function monitoringInputAsesorKegiatan(
  kegiatanId: string,
): Promise<HasilMonitoringAsesorKegiatan | null> {
  const kegiatan = await db.kegiatan.findUnique({
    where: { id: kegiatanId },
    select: { id: true, judul: true, tujuan: true },
  });
  if (!kegiatan) return null;

  const [jabatanList, penugasanList] = await Promise.all([
    db.kegiatanJabatan.findMany({
      where: { kegiatanId },
      select: { id: true, namaJabatan: true, status: true },
      orderBy: { createdAt: "asc" },
    }),
    db.penugasanAsesor.findMany({
      where: {
        kegiatanPeserta: {
          kegiatanJabatan: {
            kegiatanId,
          },
        },
      },
      include: {
        asesor: {
          select: { id: true, nama: true, email: true },
        },
        metode: {
          select: { id: true, kode: true, nama: true, urutan: true },
        },
        kegiatanPeserta: {
          include: {
            peserta: {
              select: {
                id: true,
                nama: true,
                nip: true,
                jabatanSaatIni: true,
              },
            },
            kegiatanJabatan: {
              select: {
                id: true,
                namaJabatan: true,
                status: true,
              },
            },
          },
        },
      },
      orderBy: [
        { kegiatanPeserta: { kegiatanJabatan: { namaJabatan: "asc" } } },
        { kegiatanPeserta: { noUrut: "asc" } },
        { kegiatanPeserta: { peserta: { nama: "asc" } } },
        { metode: { urutan: "asc" } },
      ],
    }),
  ]);

  if (penugasanList.length === 0) {
    return {
      kegiatan,
      daftarJabatan: jabatanList,
      daftarMetode: [],
      daftarAsesor: [],
      barisPenugasan: [],
    };
  }

  const kegiatanPesertaIds = [...new Set(penugasanList.map((p) => p.kegiatanPesertaId))];
  const kegiatanJabatanIds = [...new Set(penugasanList.map((p) => p.kegiatanPeserta.kegiatanJabatanId))];

  const [semuaPenilaian, cakupanSemua] = await Promise.all([
    db.penilaian.findMany({
      where: {
        kegiatanPesertaId: { in: kegiatanPesertaIds },
      },
      select: {
        kegiatanPesertaId: true,
        metodeId: true,
        dinilaiOlehId: true,
        status: true,
        submittedAt: true,
        updatedAt: true,
      },
    }),
    db.kegiatanJabatanMetodeKompetensi.findMany({
      where: {
        kegiatanJabatanId: { in: kegiatanJabatanIds },
      },
      select: {
        kegiatanJabatanId: true,
        metodeId: true,
      },
    }),
  ]);

  // Pre-compute jumlah kompetensi per (kegiatanJabatanId, metodeId)
  const totalKompMap = new Map<string, number>();
  for (const c of cakupanSemua) {
    const key = `${c.kegiatanJabatanId}:${c.metodeId}`;
    totalKompMap.set(key, (totalKompMap.get(key) ?? 0) + 1);
  }

  const metodeMap = new Map<number, { id: number; kode: string; nama: string; urutan: number }>();
  const asesorMap = new Map<string, RekapMonitoringAsesor>();
  const barisPenugasan: BarisMonitoringPenugasan[] = [];

  for (const p of penugasanList) {
    const kj = p.kegiatanPeserta.kegiatanJabatan;
    const peserta = p.kegiatanPeserta.peserta;
    const metode = p.metode;
    const asesor = p.asesor;

    if (!metodeMap.has(metode.id)) {
      metodeMap.set(metode.id, metode);
    }

    const totalKompetensi = totalKompMap.get(`${kj.id}:${metode.id}`) ?? 0;

    // Cari penilaian untuk peserta + metode ini
    const milikTugas = semuaPenilaian.filter(
      (n) => n.kegiatanPesertaId === p.kegiatanPesertaId && n.metodeId === metode.id,
    );
    const terisi = milikTugas.length;
    const submitted = milikTugas.filter((n) => n.status === "submitted").length;

    const statusPengerjaan: "belum" | "draft" | "selesai" =
      totalKompetensi > 0 && submitted === totalKompetensi
        ? "selesai"
        : terisi > 0
          ? "draft"
          : "belum";

    // Cari waktu terakhir update atau submit
    let waktuTerakhirDate: Date | null = null;
    for (const n of milikTugas) {
      const candidate = n.submittedAt ?? n.updatedAt;
      if (!waktuTerakhirDate || candidate.getTime() > waktuTerakhirDate.getTime()) {
        waktuTerakhirDate = candidate;
      }
    }

    barisPenugasan.push({
      penugasanId: p.id,
      kegiatanPesertaId: p.kegiatanPesertaId,
      noUrut: p.kegiatanPeserta.noUrut,
      namaPeserta: peserta.nama,
      nipPeserta: peserta.nip,
      jabatanSaatIni: peserta.jabatanSaatIni,
      jabatanId: kj.id,
      namaJabatan: kj.namaJabatan,
      statusJabatan: kj.status,
      metodeId: metode.id,
      kodeMetode: metode.kode,
      namaMetode: metode.nama,
      asesorId: asesor.id,
      namaAsesor: asesor.nama,
      emailAsesor: asesor.email,
      totalKompetensi,
      terisi,
      submitted,
      statusPengerjaan,
      waktuTerakhir: waktuTerakhirDate ? waktuTerakhirDate.toISOString() : null,
    });

    let rekapAsesor = asesorMap.get(asesor.id);
    if (!rekapAsesor) {
      rekapAsesor = {
        id: asesor.id,
        nama: asesor.nama,
        email: asesor.email,
        totalTugas: 0,
        selesai: 0,
        draft: 0,
        belum: 0,
      };
      asesorMap.set(asesor.id, rekapAsesor);
    }
    rekapAsesor.totalTugas += 1;
    if (statusPengerjaan === "selesai") rekapAsesor.selesai += 1;
    else if (statusPengerjaan === "draft") rekapAsesor.draft += 1;
    else rekapAsesor.belum += 1;
  }

  const daftarMetode = [...metodeMap.values()]
    .sort((a, b) => a.urutan - b.urutan)
    .map(({ id, kode, nama }) => ({ id, kode, nama }));

  const daftarAsesor = [...asesorMap.values()].sort((a, b) => a.nama.localeCompare(b.nama, "id"));

  return {
    kegiatan,
    daftarJabatan: jabatanList,
    daftarMetode,
    daftarAsesor,
    barisPenugasan,
  };
}
