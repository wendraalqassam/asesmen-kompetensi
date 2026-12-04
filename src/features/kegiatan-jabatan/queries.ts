import { cache } from "react";
import { db } from "@/server/db";
import { statusBerikutnya } from "@/features/kegiatan/service";
import { totalBobotPerKompetensi } from "@/features/skoring/hitung";
import { kompetensiBelumTerpetakan } from "@/features/nilai-indikator/queries";

export type TujuanPerbaikanStatus =
  | "metode"
  | "kompetensi"
  | "bobot"
  | "peserta"
  | "plotting"
  | "nilai-indikator"
  | "apk"
  | "sjt"
  | "rekap";

export interface MasalahKesiapanStatus {
  pesan: string;
  tujuan: TujuanPerbaikanStatus;
}

export function daftarJabatanKegiatan(kegiatanId: string) {
  return db.kegiatanJabatan.findMany({
    where: { kegiatanId },
    orderBy: { createdAt: "asc" },
    include: { _count: { select: { peserta: true } } },
  });
}

export async function statusKegiatanJabatan(id: string) {
  const jabatan = await db.kegiatanJabatan.findUnique({ where: { id }, select: { status: true } });
  return jabatan?.status ?? null;
}

// cache(): layout dan page halaman Target Jabatan yang sama memanggil ini
// dalam satu request (layout utk header, page utk detail) — dedup query.
export const kegiatanJabatanById = cache(async (id: string) => {
  const jabatan = await db.kegiatanJabatan.findUnique({
    where: { id },
    include: {
      kegiatan: { select: { id: true, judul: true } },
      metode: { include: { metode: true } },
      kompetensi: { include: { kompetensi: true } },
      _count: { select: { peserta: true } },
    },
  });
  if (!jabatan) return null;

  return {
    ...jabatan,
    // urutkan sesuai definisi urutan metode di master data
    metode: [...jabatan.metode].sort((a, b) => a.metode.urutan - b.metode.urutan),
    kompetensi: [...jabatan.kompetensi].sort((a, b) => a.kompetensi.urutan - b.kompetensi.urutan),
  };
});

/** Metode yang dipilih utk Target Jabatan ini — dipakai lintas fitur. */
export async function metodeTerpilihJabatan(kegiatanJabatanId: string) {
  const rows = await db.kegiatanJabatanMetode.findMany({
    where: { kegiatanJabatanId },
    include: { metode: true },
    orderBy: { metode: { urutan: "asc" } },
  });
  return rows.map((r) => r.metode);
}

/** Kompetensi yang dipilih utk simulasi Target Jabatan ini (subset katalog master) — dipakai lintas fitur. */
export async function kompetensiTerpilihJabatan(kegiatanJabatanId: string) {
  const rows = await db.kegiatanJabatanKompetensi.findMany({
    where: { kegiatanJabatanId },
    include: { kompetensi: true },
    orderBy: { kompetensi: { urutan: "asc" } },
  });
  return rows.map((r) => r.kompetensi);
}

/** Metode yang butuh plotting asesor UNTUK Target Jabatan ini (irisan metode terpilih & inputOleh=asesor). */
export function metodeAsesorJabatan(kegiatanJabatanId: string) {
  return db.metode.findMany({
    where: { inputOleh: "asesor", kegiatanJabatanMetode: { some: { kegiatanJabatanId } } },
    orderBy: { urutan: "asc" },
  });
}

/**
 * Bobot Penilaian (bobot per sel metode x kompetensi) Target Jabatan ini —
 * dikelompokkan per metodeId lalu kompetensiId, dipakai matrix editable di
 * Ringkasan. metodeId -> kompetensiId -> bobot; kosong = tidak dicakup.
 */
export async function metodeKompetensiJabatan(kegiatanJabatanId: string) {
  const rows = await db.kegiatanJabatanMetodeKompetensi.findMany({ where: { kegiatanJabatanId } });
  const perMetode = new Map<number, Record<number, number>>();
  for (const r of rows) {
    const perKompetensi = perMetode.get(r.metodeId) ?? {};
    perKompetensi[r.kompetensiId] = Number(r.bobot);
    perMetode.set(r.metodeId, perKompetensi);
  }
  return perMetode;
}

/**
 * Kumpulkan SEMUA syarat yang belum terpenuhi utk maju ke status
 * berikutnya dari status Target Jabatan SAAT INI (bukan berhenti di
 * masalah pertama) — dipakai gerbang kegiatan-jabatan/service.ts
 * majukanStatus (lempar semuanya sekaligus, bukan whack-a-mole satu-satu)
 * DAN badge peringatan di tab nav (SubnavJabatan) supaya admin bisa lihat
 * dari tab mana pun apa yang masih perlu dibereskan, tanpa harus klik
 * "Majukan Status" dulu buat tahu. Kosong (sudah final, atau semua syarat
 * terpenuhi) = boleh maju.
 */
export async function masalahKesiapanStatus(kegiatanJabatanId: string): Promise<MasalahKesiapanStatus[]> {
  const jabatan = await db.kegiatanJabatan.findUniqueOrThrow({
    where: { id: kegiatanJabatanId },
    include: { metode: { include: { metode: true } }, kompetensi: { include: { kompetensi: true } } },
  });
  const berikutnya = statusBerikutnya(jabatan.status);
  if (!berikutnya) return [];

  const masalah: MasalahKesiapanStatus[] = [];

  if (berikutnya === "persiapan" || berikutnya === "berlangsung") {
    if (jabatan.metode.length === 0) {
      masalah.push({ pesan: "Pilih minimal satu Metode", tujuan: "metode" });
    }
    if (jabatan.kompetensi.length === 0) {
      masalah.push({ pesan: "Pilih minimal satu Kompetensi Simulasi", tujuan: "kompetensi" });
    }
    if (jabatan.metode.length > 0 && jabatan.kompetensi.length > 0) {
      const cakupanRows = await db.kegiatanJabatanMetodeKompetensi.findMany({ where: { kegiatanJabatanId } });
      const totalBobot = totalBobotPerKompetensi(
        jabatan.kompetensi.map((k) => k.kompetensiId),
        cakupanRows.map((c) => ({ kompetensiId: c.kompetensiId, bobot: Number(c.bobot) })),
      );
      const belumPas = jabatan.kompetensi.filter((k) => totalBobot[k.kompetensiId] !== 100);
      if (belumPas.length > 0) {
        const daftar = belumPas.map((k) => `${k.kompetensi.nama} (${totalBobot[k.kompetensiId]}%)`).join(", ");
        masalah.push({ pesan: `Bobot Penilaian belum tepat 100% untuk: ${daftar}`, tujuan: "bobot" });
      }

      const levelBelumDiisi = jabatan.kompetensi.filter(
        (k) => !k.levelStandar || k.levelStandar < 1 || k.levelStandar > 5,
      );
      if (levelBelumDiisi.length > 0) {
        const daftar = levelBelumDiisi.map((k) => k.kompetensi.nama).join(", ");
        masalah.push({ pesan: `Level Standar belum diisi (1-5) untuk: ${daftar}`, tujuan: "bobot" });
      }
    }
  }

  if (berikutnya === "berlangsung") {
    const jumlahPeserta = await db.kegiatanPeserta.count({ where: { kegiatanJabatanId } });
    if (jumlahPeserta === 0) {
      masalah.push({ pesan: "Tambahkan minimal satu peserta", tujuan: "peserta" });
    }

    const metodeAsesorIds = jabatan.metode.filter((m) => m.metode.inputOleh === "asesor").map((m) => m.metodeId);
    if (jumlahPeserta > 0 && metodeAsesorIds.length > 0) {
      const totalWajibDiplot = jumlahPeserta * metodeAsesorIds.length;
      const sudahDiplot = await db.penugasanAsesor.count({
        where: { kegiatanPeserta: { kegiatanJabatanId }, metodeId: { in: metodeAsesorIds } },
      });
      if (sudahDiplot < totalWajibDiplot) {
        masalah.push({
          pesan: `Penugasan Asesor belum lengkap — ${totalWajibDiplot - sudahDiplot} dari ${totalWajibDiplot} kombinasi peserta x metode belum ada asesornya`,
          tujuan: "plotting",
        });
      }
    }

    // Skor Kompetensi wajib sudah diatur sebelum Mulai Asesmen
    const jumlahSkala = await db.kegiatanSkalaNilai.count({ where: { kegiatanJabatanId } });
    if (jumlahSkala === 0) {
      masalah.push({
        pesan: "Skor Kompetensi belum diatur — buat minimal satu Skala Nilai pada tab Skor Kompetensi",
        tujuan: "nilai-indikator",
      });
    } else {
      const skalaTanpaOpsi = await db.kegiatanSkalaNilai.findMany({
        where: { kegiatanJabatanId, opsi: { none: {} } },
        select: { nama: true },
      });
      if (skalaTanpaOpsi.length > 0) {
        masalah.push({
          pesan: `Opsi Skala Nilai belum diatur untuk: ${skalaTanpaOpsi.map((s) => s.nama).join(", ")}`,
          tujuan: "nilai-indikator",
        });
      }

      const belumTerpetakan = await kompetensiBelumTerpetakan(kegiatanJabatanId);
      if (belumTerpetakan.length > 0) {
        masalah.push({
          pesan: `Skor Kompetensi belum diatur untuk kompetensi: ${belumTerpetakan.map((k) => k.nama).join(", ")}`,
          tujuan: "nilai-indikator",
        });
      }
    }
  }

  // Sebelum "Tutup ke Review" (berlangsung -> review), seluruh penilaian peserta
  // (termasuk APK, SJT, dan seluruh metode asesor) WAJIB berstatus Lengkap (submitted).
  if (berikutnya === "review") {
    const [pesertaList, selWajib, semuaSubmitted] = await Promise.all([
      db.kegiatanPeserta.findMany({
        where: { kegiatanJabatanId },
        select: { id: true, peserta: { select: { nama: true } } },
        orderBy: [{ noUrut: "asc" }, { peserta: { nama: "asc" } }],
      }),
      db.kegiatanJabatanMetodeKompetensi.findMany({
        where: { kegiatanJabatanId },
        select: { metodeId: true, kompetensiId: true },
      }),
      db.penilaian.findMany({
        where: { kegiatanPeserta: { kegiatanJabatanId }, status: "submitted" },
        select: { kegiatanPesertaId: true, metodeId: true, kompetensiId: true },
      }),
    ]);

    if (pesertaList.length === 0) {
      masalah.push({ pesan: "Belum ada peserta pada Target Jabatan ini", tujuan: "peserta" });
    } else {
      const submittedSet = new Set(
        semuaSubmitted.map((p) => `${p.kegiatanPesertaId}:${p.metodeId}:${p.kompetensiId}`),
      );

      // Cek spesifik APK (jika metode APK aktif)
      const metodeApk = jabatan.metode.find((m) => m.metode.kode === "APK");
      if (metodeApk) {
        const kompetensiApkIds = selWajib
          .filter((c) => c.metodeId === metodeApk.metodeId)
          .map((c) => c.kompetensiId);
        if (kompetensiApkIds.length > 0) {
          const apkBelumLengkap = pesertaList.filter((kp) =>
            kompetensiApkIds.some((kId) => !submittedSet.has(`${kp.id}:${metodeApk.metodeId}:${kId}`)),
          );
          if (apkBelumLengkap.length > 0) {
            masalah.push({
              pesan: `Nilai APK belum lengkap untuk ${apkBelumLengkap.length} dari ${pesertaList.length} peserta`,
              tujuan: "apk",
            });
          }
        }
      }

      // Cek spesifik SJT (jika metode SJT aktif)
      const metodeSjt = jabatan.metode.find((m) => m.metode.kode === "SJT");
      if (metodeSjt) {
        const kompetensiSjtIds = selWajib
          .filter((c) => c.metodeId === metodeSjt.metodeId)
          .map((c) => c.kompetensiId);
        if (kompetensiSjtIds.length > 0) {
          const sjtBelumLengkap = pesertaList.filter((kp) =>
            kompetensiSjtIds.some((kId) => !submittedSet.has(`${kp.id}:${metodeSjt.metodeId}:${kId}`)),
          );
          if (sjtBelumLengkap.length > 0) {
            masalah.push({
              pesan: `Nilai SJT belum lengkap untuk ${sjtBelumLengkap.length} dari ${pesertaList.length} peserta`,
              tujuan: "sjt",
            });
          }
        }
      }

      // Cek kelengkapan menyeluruh setiap peserta (identik dengan kolom Kelengkapan di Rekap Hasil)
      const selWajibByKomp = new Map<number, number[]>();
      for (const mk of selWajib) {
        const list = selWajibByKomp.get(mk.kompetensiId);
        if (list) list.push(mk.metodeId);
        else selWajibByKomp.set(mk.kompetensiId, [mk.metodeId]);
      }

      const pesertaBelumLengkap = pesertaList.filter((kp) => {
        if (jabatan.kompetensi.length === 0) return true;
        return jabatan.kompetensi.some((k) => {
          const metodeIds = selWajibByKomp.get(k.kompetensiId) ?? [];
          if (metodeIds.length === 0) return true;
          return metodeIds.some((mId) => !submittedSet.has(`${kp.id}:${mId}:${k.kompetensiId}`));
        });
      });

      if (pesertaBelumLengkap.length > 0) {
        const contohNama =
          pesertaBelumLengkap.length <= 3
            ? pesertaBelumLengkap.map((kp) => kp.peserta.nama).join(", ")
            : `${pesertaBelumLengkap
                .slice(0, 3)
                .map((kp) => kp.peserta.nama)
                .join(", ")}, dan ${pesertaBelumLengkap.length - 3} lainnya`;
        masalah.push({
          pesan: `Masih ada ${pesertaBelumLengkap.length} dari ${pesertaList.length} peserta yang belum lengkap penilaiannya (${contohNama})`,
          tujuan: "rekap",
        });
      }
    }
  }

  return masalah;
}
