"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { kembalikanStatusAction } from "@/features/kegiatan-jabatan/actions";
import type { StatusKegiatan } from "@/generated/prisma/client";

const INFO_KEMBALIKAN: Partial<
  Record<
    StatusKegiatan,
    {
      labelTombol: string;
      namaTahapTujuan: string;
      namaTahapSaatIni: string;
      deskripsi: string;
    }
  >
> = {
  persiapan: {
    labelTombol: "Kembalikan ke Draf",
    namaTahapSaatIni: "Persiapan",
    namaTahapTujuan: "Draf",
    deskripsi:
      "Status Target Jabatan akan dikembalikan dari Persiapan ke Draf. Seluruh pengaturan dan data peserta yang sudah diisi tetap tersimpan.",
  },
  berlangsung: {
    labelTombol: "Kembalikan ke Persiapan",
    namaTahapSaatIni: "Berlangsung",
    namaTahapTujuan: "Persiapan",
    deskripsi:
      "Status Target Jabatan akan dikembalikan dari Berlangsung ke Persiapan. Pengaturan Metode, Kompetensi Simulasi, Bobot Penilaian, Level Standar, dan Plotting Asesor akan dibuka kembali untuk diubah. Selama tahap Persiapan, asesor sementara tidak dapat mengisi penilaian. Seluruh nilai yang sudah diinput tetap tersimpan.",
  },
  review: {
    labelTombol: "Kembalikan ke Berlangsung",
    namaTahapSaatIni: "Review",
    namaTahapTujuan: "Berlangsung",
    deskripsi:
      "Status Target Jabatan akan dikembalikan dari Review ke Berlangsung. Asesor dapat kembali mengedit dan menyubmit penilaian, serta admin dapat mengelola data peserta. Seluruh nilai yang sudah ada tetap tersimpan.",
  },
  final: {
    labelTombol: "Kembalikan ke Review",
    namaTahapSaatIni: "Final",
    namaTahapTujuan: "Review",
    deskripsi:
      "Status Target Jabatan akan dikembalikan dari Final ke Review. Arsip hasil final (snapshot) akan dihapus agar rekap kembali dihitung secara langsung (live), dan dokumen rekap yang masih menunggu tanda tangan akan dibatalkan. Seluruh nilai penilaian asesor tetap tersimpan.",
  },
};

export function TombolKembalikanStatus({
  kegiatanId,
  kegiatanJabatanId,
  namaJabatan,
  status,
}: {
  kegiatanId: string;
  kegiatanJabatanId: string;
  namaJabatan: string;
  status: StatusKegiatan;
}) {
  const [open, setOpen] = useState(false);
  const [alasan, setAlasan] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const info = INFO_KEMBALIKAN[status];
  if (!info) return null; // status draft: sudah tahap paling awal

  function konfirmasiKembalikan() {
    setError(null);
    startTransition(async () => {
      const hasil = await kembalikanStatusAction(kegiatanId, kegiatanJabatanId, alasan);
      if (!hasil.ok) {
        setError(hasil.error);
        return;
      }
      toast.success(`Status berhasil dikembalikan ke tahap ${info!.namaTahapTujuan}`);
      setOpen(false);
      setAlasan("");
      router.refresh();
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) {
          setError(null);
          setAlasan("");
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" disabled={pending}>
          <RotateCcw className="size-4" />
          {info.labelTombol}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            Kembalikan Tahap ke {info.namaTahapTujuan}?
          </DialogTitle>
          <DialogDescription>
            Target Jabatan <strong>{namaJabatan}</strong> saat ini berada pada tahap{" "}
            <strong>{info.namaTahapSaatIni}</strong>. {info.deskripsi}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-2">
          <Label htmlFor="alasan-kembalikan-status" className="text-xs text-muted-foreground">
            Alasan pengembalian (opsional — dicatat pada Audit Log)
          </Label>
          <Textarea
            id="alasan-kembalikan-status"
            value={alasan}
            onChange={(e) => setAlasan(e.target.value)}
            placeholder="Contoh: Perlu revisi nilai peserta atau penyesuaian bobot..."
            rows={3}
            disabled={pending}
          />
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={pending}>
            Batal
          </Button>
          <Button variant="default" onClick={konfirmasiKembalikan} disabled={pending}>
            {pending ? "Memproses..." : `Ya, ${info.labelTombol}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
