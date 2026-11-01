"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, RefreshCw } from "lucide-react";

interface StatusWa {
  provider: string;
  status?: string;
  qrDataUrl?: string | null;
  terhubung?: boolean;
  configured?: boolean;
  error?: string;
}

/** Polling ringan (4 detik) — QR Baileys berganti berkala sampai discan. */
export function PanelStatusWa() {
  const [status, setStatus] = useState<StatusWa | null>(null);

  useEffect(() => {
    let batal = false;
    async function ambil() {
      try {
        const res = await fetch("/api/notifikasi/wa-status", { cache: "no-store" });
        const data = (await res.json()) as StatusWa;
        if (!batal) setStatus(data);
      } catch {
        // diamkan, dicoba lagi di interval berikutnya
      }
    }
    ambil();
    const id = setInterval(ambil, 4000);
    return () => {
      batal = true;
      clearInterval(id);
    };
  }, []);

  if (!status) return <p className="text-sm text-muted-foreground">Memuat status...</p>;

  if (status.error) {
    return <p className="text-sm text-destructive">notif-service tidak dapat dihubungi: {status.error}</p>;
  }

  if (status.provider !== "wwebjs") {
    return (
      <p className="text-sm text-muted-foreground">
        Provider aktif di notif-service saat ini: <span className="font-mono">{status.provider}</span>
        {status.configured === false && " (belum terkonfigurasi)"}
      </p>
    );
  }

  if (status.terhubung) {
    return (
      <div className="flex items-center gap-2 text-sm text-primary">
        <CheckCircle2 className="size-4" /> WhatsApp tersambung.
      </div>
    );
  }

  if (status.qrDataUrl) {
    return (
      <div className="flex flex-col items-start gap-2">
        <p className="text-sm text-muted-foreground">
          Buka WhatsApp di HP → Perangkat Tertaut → Tautkan Perangkat, lalu pindai kode ini:
        </p>
        {/* eslint-disable-next-line @next/next/no-img-element -- data URL, bukan aset statis */}
        <img src={status.qrDataUrl} alt="QR login WhatsApp" className="size-52 rounded-md border" />
        <p className="text-xs text-muted-foreground">Kode akan diperbarui otomatis bila kedaluwarsa.</p>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      <RefreshCw className="size-4 animate-spin" /> Menyiapkan koneksi WhatsApp...
    </div>
  );
}
