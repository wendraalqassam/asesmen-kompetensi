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
import { hapusPesertaAction } from "@/features/peserta/actions";

/** Konfirmasi hapus peserta dari Target Jabatan ini — plotting & penilaiannya di sini ikut terhapus (cascade). */
export function DialogHapusPeserta({
  kegiatanId,
  kegiatanJabatanId,
  kegiatanPesertaId,
  namaPeserta,
  terkunci,
}: {
  kegiatanId: string;
  kegiatanJabatanId: string;
  kegiatanPesertaId: string;
  namaPeserta: string;
  /** Dikunci sejak status "berlangsung" — lihat features/kegiatan/service.ts pengaturanTerkunci. */
  terkunci: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function hapus() {
    setError(null);
    startTransition(async () => {
      const hasil = await hapusPesertaAction(kegiatanId, kegiatanJabatanId, kegiatanPesertaId);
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
          title={terkunci ? "Terkunci — Target Jabatan ini sudah mulai berlangsung" : "Hapus peserta"}
        >
          <Trash2 className="size-4" />
        </Button>
      </DialogTrigger>
      {open && (
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus Peserta dari Target Jabatan Ini?</DialogTitle>
            <DialogDescription>
              <strong>{namaPeserta}</strong> akan dilepas dari Target Jabatan ini — plotting asesor dan penilaian yang
              sudah diinput untuk peserta ini di sini ikut terhapus. Data master peserta (identitasnya) tetap ada dan
              tidak terpengaruh kalau ia terdaftar di Target Jabatan lain. Tindakan ini tidak bisa dibatalkan.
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
      )}
    </Dialog>
  );
}
