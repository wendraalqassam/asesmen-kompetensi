// Logika inti perhitungan skor — murni tanpa dependensi, mudah di-unit-test
// terhadap angka di Excel sumber. Rumus: docs/KONSEP-APLIKASI.md bab 1.4-1.5.

export type Rekomendasi = "MEMENUHI_SYARAT" | "MASIH_MEMENUHI_SYARAT" | "KURANG_MEMENUHI_SYARAT";

/** Label tampilan baku — dipakai UI (badge) maupun export dokumen. */
export const LABEL_REKOMENDASI: Record<Rekomendasi, string> = {
  MEMENUHI_SYARAT: "Memenuhi Syarat",
  MASIH_MEMENUHI_SYARAT: "Masih Memenuhi Syarat",
  KURANG_MEMENUHI_SYARAT: "Kurang Memenuhi Syarat",
};

export interface AmbangRekomendasi {
  memenuhi: number; //      default 0.80
  masihMemenuhi: number; // default 0.68
}

/** Skor dari jumlah indikator terpenuhi pada level n: 1 -> n-0.75, 2 -> n-0.25, 3 -> n */
export function skorDariIndikator(level: number, jumlahTerpenuhi: number): number {
  if (jumlahTerpenuhi < 1 || jumlahTerpenuhi > 3) {
    throw new Error(`Jumlah indikator terpenuhi harus 1-3, diterima: ${jumlahTerpenuhi}`);
  }
  const pengurang = { 1: 0.75, 2: 0.25, 3: 0 }[jumlahTerpenuhi as 1 | 2 | 3];
  return level - pengurang;
}

/**
 * Capaian satu kompetensi = Σ (bobot metode × skor metode).
 * bobot dalam persen (5, 25, 20, 50), skor per metode 0-5.
 */
export function capaianKompetensi(entri: { bobot: number; skor: number }[]): number {
  return entri.reduce((total, e) => total + (e.bobot / 100) * e.skor, 0);
}

/**
 * Total bobot semua sel metode x kompetensi yang mencakup tiap kompetensi —
 * harus tepat 100 kalau konfigurasi Bobot Penilaian Target Jabatan sudah
 * benar (satu kompetensi lazimnya TIDAK dicakup semua metode sekaligus,
 * mis. Analisa Kasus & LGD saling menggantikan, bukan ditotal berbarengan).
 * Tiap sel sudah bawa bobotnya sendiri (kegiatan_jabatan_metode_kompetensi),
 * jadi tinggal dijumlah per kompetensiId.
 */
export function totalBobotPerKompetensi(
  kompetensiIds: number[],
  sel: { kompetensiId: number; bobot: number }[],
): Record<number, number> {
  const totals: Record<number, number> = Object.fromEntries(kompetensiIds.map((id) => [id, 0]));
  for (const s of sel) {
    if (s.kompetensiId in totals) totals[s.kompetensiId] += s.bobot;
  }
  return totals;
}

/**
 * JPM = total skor semua kompetensi / Total Standar. Total Standar adalah
 * SUM Level Standar tiap kompetensi (bukan satu level dikali jumlah
 * kompetensi — tiap kompetensi boleh punya standar berbeda, lihat
 * KegiatanJabatanKompetensi.levelStandar di schema.prisma).
 */
export function hitungJpm(totalSkor: number, totalStandar: number): number {
  return totalSkor / totalStandar;
}

export function tentukanRekomendasi(
  jpm: number,
  ambang: AmbangRekomendasi = { memenuhi: 0.8, masihMemenuhi: 0.68 },
): Rekomendasi {
  if (jpm >= ambang.memenuhi) return "MEMENUHI_SYARAT";
  if (jpm >= ambang.masihMemenuhi) return "MASIH_MEMENUHI_SYARAT";
  return "KURANG_MEMENUHI_SYARAT";
}

export interface KuotaAreaKompetensi {
  rekomendasi: Rekomendasi;
  labelKategori: string;
  rentangJpm: string;
  jumlahKekuatan: number;
  jumlahPengembangan: number;
}

/**
 * Tentukan jumlah pointer Area Kekuatan dan Area Pengembangan berdasarkan JPM:
 * - >= 90%          : 6 Kekuatan, 1 Pengembangan (Memenuhi Syarat)
 * - >= 80% - < 90%  : 5 Kekuatan, 2 Pengembangan (Memenuhi Syarat)
 * - >= 74% - < 80%  : 4 Kekuatan, 3 Pengembangan (Masih Memenuhi Syarat)
 * - >= 68% - < 74%  : 3 Kekuatan, 4 Pengembangan (Masih Memenuhi Syarat)
 * - >= 58% - < 68%  : 2 Kekuatan, 5 Pengembangan (Kurang Memenuhi Syarat)
 * - < 58%           : 1 Kekuatan, 6 Pengembangan (Kurang Memenuhi Syarat)
 */
export function kuotaAreaKompetensi(jpm: number): KuotaAreaKompetensi {
  if (jpm >= 0.9) {
    return {
      rekomendasi: "MEMENUHI_SYARAT",
      labelKategori: LABEL_REKOMENDASI.MEMENUHI_SYARAT,
      rentangJpm: "≥ 90% – 100%+",
      jumlahKekuatan: 6,
      jumlahPengembangan: 1,
    };
  }
  if (jpm >= 0.8) {
    return {
      rekomendasi: "MEMENUHI_SYARAT",
      labelKategori: LABEL_REKOMENDASI.MEMENUHI_SYARAT,
      rentangJpm: "80% – < 90%",
      jumlahKekuatan: 5,
      jumlahPengembangan: 2,
    };
  }
  if (jpm >= 0.74) {
    return {
      rekomendasi: "MASIH_MEMENUHI_SYARAT",
      labelKategori: LABEL_REKOMENDASI.MASIH_MEMENUHI_SYARAT,
      rentangJpm: "74% – < 80%",
      jumlahKekuatan: 4,
      jumlahPengembangan: 3,
    };
  }
  if (jpm >= 0.68) {
    return {
      rekomendasi: "MASIH_MEMENUHI_SYARAT",
      labelKategori: LABEL_REKOMENDASI.MASIH_MEMENUHI_SYARAT,
      rentangJpm: "68% – < 74%",
      jumlahKekuatan: 3,
      jumlahPengembangan: 4,
    };
  }
  if (jpm >= 0.58) {
    return {
      rekomendasi: "KURANG_MEMENUHI_SYARAT",
      labelKategori: LABEL_REKOMENDASI.KURANG_MEMENUHI_SYARAT,
      rentangJpm: "58% – < 68%",
      jumlahKekuatan: 2,
      jumlahPengembangan: 5,
    };
  }
  return {
    rekomendasi: "KURANG_MEMENUHI_SYARAT",
    labelKategori: LABEL_REKOMENDASI.KURANG_MEMENUHI_SYARAT,
    rentangJpm: "< 58%",
    jumlahKekuatan: 1,
    jumlahPengembangan: 6,
  };
}

export interface ItemKompetensiArea {
  kode: string;
  nama: string;
  capaian: number;
  standar: number;
}

export interface HasilAreaKompetensi extends KuotaAreaKompetensi {
  areaKekuatan: ItemKompetensiArea[];
  areaPengembangan: ItemKompetensiArea[];
}

/**
 * Hitung daftar kompetensi yang masuk Area Kekuatan (skor capaian tertinggi)
 * dan Area Pengembangan (skor capaian terendah) sesuai kuota JPM peserta.
 */
export function hitungAreaKompetensi(
  perKompetensi: ItemKompetensiArea[],
  jpm: number,
): HasilAreaKompetensi {
  const kuota = kuotaAreaKompetensi(jpm);
  const denganUrutan = perKompetensi.map((item, idx) => ({
    item,
    idx,
    rasio: item.standar > 0 ? item.capaian / item.standar : item.capaian,
  }));

  // Area Kekuatan: skor capaian tertinggi, tie-breaker rasio tertinggi lalu urutan standar
  const urutTertinggi = [...denganUrutan].sort((a, b) => {
    if (b.item.capaian !== a.item.capaian) return b.item.capaian - a.item.capaian;
    if (b.rasio !== a.rasio) return b.rasio - a.rasio;
    return a.idx - b.idx;
  });
  const areaKekuatan = urutTertinggi.slice(0, kuota.jumlahKekuatan).map((x) => x.item);
  const kodeKekuatan = new Set(areaKekuatan.map((k) => k.kode));

  // Area Pengembangan: skor capaian terendah (tidak tumpang-tindih dgn Area Kekuatan)
  const sisaUntukPengembangan = denganUrutan.filter((x) => !kodeKekuatan.has(x.item.kode));
  const urutTerendah = [...sisaUntukPengembangan].sort((a, b) => {
    if (a.item.capaian !== b.item.capaian) return a.item.capaian - b.item.capaian;
    if (a.rasio !== b.rasio) return a.rasio - b.rasio;
    return a.idx - b.idx;
  });
  const areaPengembangan = urutTerendah.slice(0, kuota.jumlahPengembangan).map((x) => x.item);

  return {
    ...kuota,
    areaKekuatan,
    areaPengembangan,
  };
}
