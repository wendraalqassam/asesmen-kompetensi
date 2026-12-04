"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { majukanStatusAction } from "@/features/kegiatan-jabatan/actions";
import type { TujuanPerbaikanStatus } from "@/features/kegiatan-jabatan/queries";
import type { StatusKegiatan } from "@/generated/prisma/client";

const LABEL_BERIKUTNYA: Partial<Record<StatusKegiatan, string>> = {
  draft: "Mulai Persiapan",
  persiapan: "Mulai Asesmen",
  berlangsung: "Tutup ke Review",
  review: "Finalisasi",
};

/**
 * Tiap tujuan perbaikan (lihat ValidasiMajukanStatusError) mengarah ke
 * KARTU/TAB yang berbeda-beda — Metode/Kompetensi/Bobot/Peserta ada di tab
 * Ringkasan (pakai anchor #id supaya langsung scroll ke kartunya, lihat id
 * di masing-masing Card pada page.tsx), Plotting ada di tab tersendiri.
 */
function tujuanKe(
  tujuan: TujuanPerbaikanStatus,
  kegiatanId: string,
  kegiatanJabatanId: string,
): { href: string; label: string } {
  const dasar = `/kegiatan/${kegiatanId}/jabatan/${kegiatanJabatanId}`;
  switch (tujuan) {
    case "metode":
      return { href: `${dasar}#metode`, label: "Buka Metode" };
    case "kompetensi":
      return { href: `${dasar}#kompetensi-simulasi`, label: "Buka Kompetensi Simulasi" };
    case "bobot":
      return { href: `${dasar}#bobot-penilaian`, label: "Buka Bobot Penilaian" };
    case "peserta":
      return { href: `${dasar}#peserta`, label: "Buka Peserta" };
    case "plotting":
      return { href: `${dasar}/plotting`, label: "Buka Penugasan Asesor" };
    case "nilai-indikator":
      return { href: `${dasar}/nilai-indikator`, label: "Buka Skor Kompetensi" };
    case "apk":
      return { href: `${dasar}/apk`, label: "Buka Nilai APK" };
    case "sjt":
      return { href: `${dasar}/sjt`, label: "Buka Nilai SJT" };
    case "rekap":
      return { href: `${dasar}/rekap`, label: "Buka Rekap Hasil" };
  }
}

export function TombolMajukanStatus({
  kegiatanId,
  kegiatanJabatanId,
  status,
}: {
  kegiatanId: string;
  kegiatanJabatanId: string;
  status: StatusKegiatan;
}) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const label = LABEL_BERIKUTNYA[status];

  if (!label) return null; // status final: tidak ada tahap lanjutan

  function majukan() {
    startTransition(async () => {
      const hasil = await majukanStatusAction(kegiatanId, kegiatanJabatanId);
      if (hasil.ok) {
        router.refresh();
        return;
      }
      // "tujuan" (dari ValidasiMajukanStatusError) menunjuk PERSIS kartu/tab
      // mana yang perlu diperbaiki — bukan selalu Ringkasan, mis. Plotting
      // Asesor belum lengkap perbaikannya ada di tab Plotting sendiri.
      if ("tujuan" in hasil) {
        const { href, label: labelAksi } = tujuanKe(hasil.tujuan, kegiatanId, kegiatanJabatanId);
        toast.error(hasil.error, {
          duration: 7000,
          action: { label: labelAksi, onClick: () => router.push(href) },
        });
      } else {
        toast.error(hasil.error, { duration: 7000 });
      }
    });
  }

  return (
    <Button onClick={majukan} disabled={pending}>
      {pending ? "Memproses..." : label}
    </Button>
  );
}
