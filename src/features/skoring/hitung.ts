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
