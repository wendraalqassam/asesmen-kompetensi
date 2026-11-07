import { db } from "@/server/db";
import type { JenisKelamin, KategoriKompetensi, Prisma } from "@/generated/prisma/client";
import {
  capaianKompetensi,
  hitungJpm,
  tentukanRekomendasi,
  totalBobotPerKompetensi,
  type AmbangRekomendasi,
  type Rekomendasi,
} from "@/features/skoring/hitung";

async function ambangRekomendasi(): Promise<AmbangRekomendasi> {
  const setting = await db.appSetting.findUnique({ where: { key: "ambang_rekomendasi" } });
  const nilai = setting?.value as Partial<AmbangRekomendasi> | undefined;
  return { memenuhi: nilai?.memenuhi ?? 0.8, masihMemenuhi: nilai?.masihMemenuhi ?? 0.68 };
}

export interface CapaianKompetensiHitung {
  kompetensiId: number;
  kode: string;
  nama: string;
  capaian: number;
  /** Level Standar kompetensi INI — bisa beda-beda antar kompetensi, lihat KegiatanJabatanKompetensi.levelStandar. */
  levelStandar: number;
  /** Semua metode wajib utk kompetensi ini sudah punya penilaian submitted. */
  lengkap: boolean;
}

export interface HasilPesertaHitung {
  kegiatanPesertaId: string;
  perKompetensi: CapaianKompetensiHitung[];
  totalSkor: number;
  totalStandar: number;
  jpm: number;
  rekomendasi: Rekomendasi;
  lengkap: boolean;
}

/**
 * Hitung capaian LIVE (belum tentu final) satu peserta dari penilaian yang
 * berstatus submitted. Kompetensi yang dihitung mengikuti kompetensi
 * simulasi Target Jabatan-nya (bab 1.6, tak selalu 9), dan Level Standar
 * diambil PER KOMPETENSI (KegiatanJabatanKompetensi.levelStandar, bisa
 * berbeda antar kompetensi — bukan lagi satu nilai Target Jabatan). Dipakai
 * baik oleh halaman Rekap (tampilan berjalan) maupun finalisasiKegiatan
 * (gerbang kelengkapan sebelum snapshot).
 */
export async function hitungHasilPeserta(kegiatanPesertaId: string): Promise<HasilPesertaHitung> {
  const kp = await db.kegiatanPeserta.findUniqueOrThrow({
    where: { id: kegiatanPesertaId },
    include: { kegiatanJabatan: { include: { kompetensi: { include: { kompetensi: true } } } } },
  });

  const kompetensiJoin = [...kp.kegiatanJabatan.kompetensi].sort((a, b) => a.kompetensi.urutan - b.kompetensi.urutan);

  const [metodeKompetensi, penilaian] = await Promise.all([
    db.kegiatanJabatanMetodeKompetensi.findMany({
      where: { kegiatanJabatanId: kp.kegiatanJabatanId },
    }),
    db.penilaian.findMany({ where: { kegiatanPesertaId, status: "submitted" } }),
  ]);

  const perKompetensi: CapaianKompetensiHitung[] = kompetensiJoin.map((kjk) => {
    const k = kjk.kompetensi;
    const selWajib = metodeKompetensi.filter((mk) => mk.kompetensiId === k.id);
    const entri = selWajib.map((mk) => {
      const p = penilaian.find((pn) => pn.metodeId === mk.metodeId && pn.kompetensiId === k.id);
      return { bobot: Number(mk.bobot), skor: p ? Number(p.skor) : 0, ada: Boolean(p) };
    });
    return {
      kompetensiId: k.id,
      kode: k.kode,
      nama: k.nama,
      capaian: capaianKompetensi(entri),
      levelStandar: kjk.levelStandar ?? 0,
      // entri.every() pada array kosong = true (vacuous truth) — kompetensi
      // yang terpilih di Kompetensi Simulasi tapi tidak dicakup metode
      // manapun yang dikonfigurasi Target Jabatan ini HARUS dianggap belum
      // lengkap (bukan "lengkap" dgn capaian 0 diam-diam), supaya salah
      // konfigurasi ini ketahuan sebelum finalisasi, bukan sesudahnya.
      lengkap: entri.length > 0 && entri.every((e) => e.ada),
    };
  });

  const totalSkor = perKompetensi.reduce((total, k) => total + k.capaian, 0);
  const totalStandar = perKompetensi.reduce((total, k) => total + k.levelStandar, 0);
  const jpm = hitungJpm(totalSkor, totalStandar);
  const ambang = await ambangRekomendasi();

  return {
    kegiatanPesertaId,
    perKompetensi,
    totalSkor,
    totalStandar,
    jpm,
    rekomendasi: tentukanRekomendasi(jpm, ambang),
    lengkap: perKompetensi.every((k) => k.lengkap),
  };
}

/**
 * Versi batch dari hitungHasilPeserta untuk seluruh peserta dalam satu Target Jabatan.
 * Mengurangi 4*N query database menjadi hanya 4 query paralel sekaligus dengan hasil perhitungan 100% identik.
 */
export async function hitungHasilPesertaJabatan(
  kegiatanJabatanId: string,
  kegiatanPesertaIds: string[],
): Promise<HasilPesertaHitung[]> {
  if (kegiatanPesertaIds.length === 0) return [];

  const [kompetensiRows, metodeKompetensi, semuaPenilaian, ambang] = await Promise.all([
    db.kegiatanJabatanKompetensi.findMany({
      where: { kegiatanJabatanId },
      include: { kompetensi: true },
    }),
    db.kegiatanJabatanMetodeKompetensi.findMany({
      where: { kegiatanJabatanId },
    }),
    db.penilaian.findMany({
      where: { kegiatanPesertaId: { in: kegiatanPesertaIds }, status: "submitted" },
      select: { kegiatanPesertaId: true, metodeId: true, kompetensiId: true, skor: true },
    }),
    ambangRekomendasi(),
  ]);

  const kompetensiJoin = [...kompetensiRows].sort((a, b) => a.kompetensi.urutan - b.kompetensi.urutan);

  // Kelompokkan sel wajib per kompetensiId
  const selWajibByKomp = new Map<number, typeof metodeKompetensi>();
  for (const mk of metodeKompetensi) {
    const list = selWajibByKomp.get(mk.kompetensiId);
    if (list) list.push(mk);
    else selWajibByKomp.set(mk.kompetensiId, [mk]);
  }

  // Kelompokkan penilaian per `${kegiatanPesertaId}:${metodeId}:${kompetensiId}`
  const penilaianMap = new Map<string, number>();
  for (const pn of semuaPenilaian) {
    penilaianMap.set(`${pn.kegiatanPesertaId}:${pn.metodeId}:${pn.kompetensiId}`, Number(pn.skor));
  }

  return kegiatanPesertaIds.map((kegiatanPesertaId) => {
    const perKompetensi: CapaianKompetensiHitung[] = kompetensiJoin.map((kjk) => {
      const k = kjk.kompetensi;
      const selWajib = selWajibByKomp.get(k.id) ?? [];
      const entri = selWajib.map((mk) => {
        const skor = penilaianMap.get(`${kegiatanPesertaId}:${mk.metodeId}:${k.id}`);
        const ada = skor !== undefined;
        return { bobot: Number(mk.bobot), skor: skor ?? 0, ada };
      });
      return {
        kompetensiId: k.id,
        kode: k.kode,
        nama: k.nama,
        capaian: capaianKompetensi(entri),
        levelStandar: kjk.levelStandar ?? 0,
        lengkap: entri.length > 0 && entri.every((e) => e.ada),
      };
    });

    const totalSkor = perKompetensi.reduce((total, k) => total + k.capaian, 0);
    const totalStandar = perKompetensi.reduce((total, k) => total + k.levelStandar, 0);
    const jpm = hitungJpm(totalSkor, totalStandar);

    return {
      kegiatanPesertaId,
      perKompetensi,
      totalSkor,
      totalStandar,
      jpm,
      rekomendasi: tentukanRekomendasi(jpm, ambang),
      lengkap: perKompetensi.every((k) => k.lengkap),
    };
  });
}

export interface SnapshotKonfigurasiJabatan {
  namaJabatan: string;
  /** Nilai AWAL/default saat ini (bukan level efektif — level efektif ada per kompetensi, lihat field kompetensi[].levelStandar). */
  levelStandar: number | null;
  metode: { kode: string; nama: string }[];
  kompetensi: { kode: string; nama: string; kategori: KategoriKompetensi; levelStandar: number | null }[];
  bobot: { metodeKode: string; kompetensiKode: string; bobot: number }[];
  skalaNilai: {
    nama: string;
    opsi: { label: string; skor: number; urutan: number }[];
    /** Kode kompetensi yang memetakan ke Skala Nilai ini. */
    kompetensi: string[];
  }[];
  peserta: {
    noUrut: number | null;
    nip: string;
    nama: string;
    jabatanSaatIni: string | null;
    jabatanTarget: string | null;
    unitKerja: string | null;
    pangkatGolongan: string | null;
    pendidikanTerakhir: string | null;
    jenisKelamin: JenisKelamin | null;
    unitOrganisasiInduk: string | null;
  }[];
}

/**
 * Kumpulkan konfigurasi Target Jabatan (bobot per sel, kompetensi & metode
 * dipakai, skala nilai, roster peserta) apa adanya saat ini — dipanggil tepat
 * sebelum finalisasi, lalu dibekukan ke kegiatan_jabatan_snapshot. Nilai
 * master (kode/nama kompetensi & metode) didenormalisasi ke teks supaya
 * arsip tetap terbaca utuh walau baris master itu diedit belakangan.
 */
export async function dataSnapshotKonfigurasi(kegiatanJabatanId: string): Promise<SnapshotKonfigurasiJabatan> {
  const [jabatan, metode, kompetensi, bobot, skalaNilai, peserta] = await Promise.all([
    db.kegiatanJabatan.findUniqueOrThrow({ where: { id: kegiatanJabatanId } }),
    db.kegiatanJabatanMetode.findMany({
      where: { kegiatanJabatanId },
      include: { metode: true },
      orderBy: { metode: { urutan: "asc" } },
    }),
    db.kegiatanJabatanKompetensi.findMany({
      where: { kegiatanJabatanId },
      include: { kompetensi: true },
      orderBy: { kompetensi: { urutan: "asc" } },
    }),
    db.kegiatanJabatanMetodeKompetensi.findMany({
      where: { kegiatanJabatanId },
      include: { metode: true, kompetensi: true },
    }),
    db.kegiatanSkalaNilai.findMany({
      where: { kegiatanJabatanId },
      include: { opsi: { orderBy: { urutan: "asc" } }, kompetensi: { include: { kompetensi: true } } },
    }),
    db.kegiatanPeserta.findMany({
      where: { kegiatanJabatanId },
      include: { peserta: true },
      orderBy: { noUrut: "asc" },
    }),
  ]);

  return {
    namaJabatan: jabatan.namaJabatan,
    levelStandar: jabatan.levelStandar,
    metode: metode.map((m) => ({ kode: m.metode.kode, nama: m.metode.nama })),
    kompetensi: kompetensi.map((k) => ({
      kode: k.kompetensi.kode,
      nama: k.kompetensi.nama,
      kategori: k.kompetensi.kategori,
      levelStandar: k.levelStandar,
    })),
    bobot: bobot.map((b) => ({
      metodeKode: b.metode.kode,
      kompetensiKode: b.kompetensi.kode,
      bobot: Number(b.bobot),
    })),
    skalaNilai: skalaNilai.map((s) => ({
      nama: s.nama,
      opsi: s.opsi.map((o) => ({ label: o.label, skor: Number(o.skor), urutan: o.urutan })),
      kompetensi: s.kompetensi.map((c) => c.kompetensi.kode),
    })),
    peserta: peserta.map((kp) => ({
      noUrut: kp.noUrut,
      nip: kp.peserta.nip,
      nama: kp.peserta.nama,
      jabatanSaatIni: kp.peserta.jabatanSaatIni,
      jabatanTarget: kp.peserta.jabatanTarget,
      unitKerja: kp.peserta.unitKerja,
      pangkatGolongan: kp.peserta.pangkatGolongan,
      pendidikanTerakhir: kp.peserta.pendidikanTerakhir,
      jenisKelamin: kp.peserta.jenisKelamin,
      unitOrganisasiInduk: kp.peserta.unitOrganisasiInduk,
    })),
  };
}

/**
 * Finalisasi: snapshot hasil SEMUA peserta satu Target Jabatan ke
 * hasil_peserta/hasil_kompetensi. Menolak bila ada peserta yang penilaiannya
 * belum lengkap (lihat KONSEP-APLIKASI.md bab 3.2 — hasil final tidak boleh
 * berubah lagi meski master data berubah kemudian, jadi harus benar sejak
 * snapshot dibuat).
 */
export async function finalisasiKegiatan(kegiatanJabatanId: string, actorId: string | null) {
  const jabatan = await db.kegiatanJabatan.findUniqueOrThrow({
    where: { id: kegiatanJabatanId },
    include: { kompetensi: { include: { kompetensi: true } } },
  });
  const cakupanRows = await db.kegiatanJabatanMetodeKompetensi.findMany({ where: { kegiatanJabatanId } });
  const totalBobot = totalBobotPerKompetensi(
    jabatan.kompetensi.map((k) => k.kompetensiId),
    cakupanRows.map((c) => ({ kompetensiId: c.kompetensiId, bobot: Number(c.bobot) })),
  );
  const bobotBelumPas = jabatan.kompetensi.filter((k) => totalBobot[k.kompetensiId] !== 100);
  if (bobotBelumPas.length > 0) {
    const daftar = bobotBelumPas.map((k) => `${k.kompetensi.nama} (${totalBobot[k.kompetensiId]}%)`).join(", ");
    throw new Error(`Bobot Penilaian belum tepat 100% untuk: ${daftar} — perbaiki sebelum finalisasi`);
  }

  const pesertaList = await db.kegiatanPeserta.findMany({
    where: { kegiatanJabatanId },
    include: { peserta: true },
  });
  if (pesertaList.length === 0) {
    throw new Error("Target Jabatan belum memiliki peserta, tidak dapat difinalisasi");
  }

  const hasilSemua = await hitungHasilPesertaJabatan(
    kegiatanJabatanId,
    pesertaList.map((kp) => kp.id),
  );

  const belumLengkap = pesertaList.filter((_, i) => !hasilSemua[i].lengkap).map((kp) => kp.peserta.nama);
  if (belumLengkap.length > 0) {
    throw new Error(`Penilaian belum lengkap untuk: ${belumLengkap.join(", ")}`);
  }

  const snapshotKonfigurasi = await dataSnapshotKonfigurasi(kegiatanJabatanId);

  await db.$transaction(async (tx) => {
    for (const h of hasilSemua) {
      const hasilPeserta = await tx.hasilPeserta.upsert({
        where: { kegiatanPesertaId: h.kegiatanPesertaId },
        update: {
          totalSkor: h.totalSkor,
          totalStandar: h.totalStandar,
          jpm: h.jpm,
          rekomendasi: h.rekomendasi,
          generatedById: actorId,
        },
        create: {
          kegiatanPesertaId: h.kegiatanPesertaId,
          totalSkor: h.totalSkor,
          totalStandar: h.totalStandar,
          jpm: h.jpm,
          rekomendasi: h.rekomendasi,
          generatedById: actorId,
        },
      });

      await tx.hasilKompetensi.deleteMany({ where: { hasilPesertaId: hasilPeserta.id } });
      await tx.hasilKompetensi.createMany({
        data: h.perKompetensi.map((k) => ({
          hasilPesertaId: hasilPeserta.id,
          kompetensiId: k.kompetensiId,
          capaian: k.capaian,
        })),
      });
    }

    await tx.kegiatanJabatanSnapshot.upsert({
      where: { kegiatanJabatanId },
      update: {
        data: snapshotKonfigurasi as unknown as Prisma.InputJsonValue,
        dibuatPada: new Date(),
        dibuatOlehId: actorId,
      },
      create: {
        kegiatanJabatanId,
        data: snapshotKonfigurasi as unknown as Prisma.InputJsonValue,
        dibuatOlehId: actorId,
      },
    });

    await tx.auditLog.create({
      data: {
        userId: actorId,
        aksi: "kegiatan_jabatan.finalisasi",
        entitas: "kegiatan_jabatan",
        entitasId: kegiatanJabatanId,
        detail: { jumlahPeserta: pesertaList.length },
      },
    });
  });
}
