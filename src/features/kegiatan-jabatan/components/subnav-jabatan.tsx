import { TabNav } from "@/components/shared/tab-nav";
import { masalahKesiapanStatus, metodeTerpilihJabatan } from "@/features/kegiatan-jabatan/queries";

const TUJUAN_DI_RINGKASAN = new Set(["metode", "kompetensi", "bobot", "peserta"]);

/**
 * Titik peringatan di tab Ringkasan/Plotting Asesor/Input APK/Input SJT kalau ada
 * syarat maju status yang belum terpenuhi (lihat masalahKesiapanStatus) —
 * supaya kelihatan dari tab mana pun, tidak cuma pas klik "Majukan Status".
 * Input APK & Input SJT hanya tampil jika metode tersebut dicentang pada tab Ringkasan.
 */
export async function SubnavJabatan({ kegiatanId, kegiatanJabatanId }: { kegiatanId: string; kegiatanJabatanId: string }) {
  const dasar = `/kegiatan/${kegiatanId}/jabatan/${kegiatanJabatanId}`;
  const [masalah, metodeJabatan] = await Promise.all([
    masalahKesiapanStatus(kegiatanJabatanId),
    metodeTerpilihJabatan(kegiatanJabatanId),
  ]);
  const kodeMetode = new Set(metodeJabatan.map((m) => m.kode));
  const adaMasalahRingkasan = masalah.some((m) => TUJUAN_DI_RINGKASAN.has(m.tujuan));
  const adaMasalahPlotting = masalah.some((m) => m.tujuan === "plotting");
  const adaMasalahNilaiIndikator = masalah.some((m) => m.tujuan === "nilai-indikator");
  const adaMasalahApk = masalah.some((m) => m.tujuan === "apk");
  const adaMasalahSjt = masalah.some((m) => m.tujuan === "sjt");
  const adaMasalahRekap = masalah.some((m) => m.tujuan === "rekap");

  const items: { href: string; label: string; peringatan?: boolean }[] = [
    { href: dasar, label: "Matriks", peringatan: adaMasalahRingkasan },
    { href: `${dasar}/nilai-indikator`, label: "Skor Kompetensi", peringatan: adaMasalahNilaiIndikator },
    { href: `${dasar}/plotting`, label: "Penugasan Asesor", peringatan: adaMasalahPlotting },
  ];

  if (kodeMetode.has("APK")) {
    items.push({ href: `${dasar}/apk`, label: "Nilai APK", peringatan: adaMasalahApk });
  }

  if (kodeMetode.has("SJT")) {
    items.push({ href: `${dasar}/sjt`, label: "Nilai SJT", peringatan: adaMasalahSjt });
  }

  items.push({ href: `${dasar}/rekap`, label: "Rekap Hasil", peringatan: adaMasalahRekap });
  items.push({ href: `${dasar}/grafik-kompetensi`, label: "Grafik Kompetensi" });

  return <TabNav items={items} />;
}
