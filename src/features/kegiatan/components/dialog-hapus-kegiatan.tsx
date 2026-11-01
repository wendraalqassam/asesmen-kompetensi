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
import { hapusKegiatanAction } from "@/features/kegiatan/actions";

/** Konfirmasi hapus Kegiatan — SEMUA Target Jabatan di dalamnya ikut terhapus (cascade). */
export function DialogHapusKegiatan({
  kegiatanId,
  judul,
  terkunci,
}: {
  kegiatanId: string;
  judul: string;
  /** Ada Target Jabatan yang sudah mulai berlangsung — lihat features/kegiatan/service.ts pengaturanTerkunci. */
  terkunci: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function hapus() {
    setError(null);
    startTransition(async () => {
      const hasil = await hapusKegiatanAction(kegiatanId);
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
              ? "Tidak dapat dihapus — kegiatan sedang berlangsung. Tutup asesmen ke tahap review terlebih dahulu."
              : "Hapus kegiatan ini"
          }
        >
          <Trash2 className="size-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Hapus Kegiatan Ini?</DialogTitle>
          <DialogDescription>
            <strong>{judul}</strong> beserta SEMUA Target Jabatan di dalamnya (metode &amp; bobot, kompetensi
            simulasi, peserta, plotting asesor, penilaian) akan dihapus permanen. Tindakan ini tidak bisa
            dibatalkan.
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
