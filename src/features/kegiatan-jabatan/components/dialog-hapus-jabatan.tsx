"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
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
import { hapusKegiatanJabatanAction } from "@/features/kegiatan-jabatan/actions";

/** Konfirmasi hapus Target Jabatan — seluruh data anaknya (metode, kompetensi, bobot, peserta, plotting, penilaian) ikut terhapus (cascade). */
export function DialogHapusJabatan({
  kegiatanId,
  kegiatanJabatanId,
  namaJabatan,
  terkunci,
}: {
  kegiatanId: string;
  kegiatanJabatanId: string;
  namaJabatan: string;
  /** Dikunci sejak status "berlangsung" — lihat features/kegiatan/service.ts pengaturanTerkunci. */
  terkunci: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function hapus() {
    setError(null);
    startTransition(async () => {
      const hasil = await hapusKegiatanJabatanAction(kegiatanId, kegiatanJabatanId);
      if (!hasil.ok) {
        setError(hasil.error);
        return;
      }
      setOpen(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          disabled={terkunci}
          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          title={
            terkunci
              ? "Tidak dapat dihapus — Target Jabatan sedang berlangsung. Tutup asesmen ke tahap review terlebih dahulu."
              : "Hapus Target Jabatan"
          }
        >
          <Trash2 className="size-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Hapus Target Jabatan Ini?</DialogTitle>
          <DialogDescription>
            <strong>{namaJabatan}</strong> beserta seluruh pengaturannya (metode &amp; bobot, kompetensi simulasi,
            skala nilai, peserta, plotting asesor, dan penilaian yang sudah diinput) akan dihapus permanen.
            Tindakan ini tidak bisa dibatalkan.
          </DialogDescription>
        </DialogHeader>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={pending}>
            Batal
          </Button>
          <Button variant="destructive" onClick={hapus} disabled={pending}>
            {pending ? "Menghapus..." : "Ya, Hapus"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
