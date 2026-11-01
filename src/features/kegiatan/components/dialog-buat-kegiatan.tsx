"use client";

import { useRef, useState, useTransition } from "react";
import { Plus } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { buatKegiatanAction } from "@/features/kegiatan/actions";

export function DialogBuatKegiatan() {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const [tanggalMulai, setTanggalMulai] = useState("");
  const [tanggalSelesai, setTanggalSelesai] = useState("");

  function onOpenChange(v: boolean) {
    setOpen(v);
    if (!v) {
      setError(null);
      setTanggalMulai("");
      setTanggalSelesai("");
      formRef.current?.reset();
    }
  }

  function handleTanggalMulaiChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value;
    setTanggalMulai(val);
    // Jika tanggal selesai sudah terisi dan lebih awal dari tanggal mulai baru, sesuaikan
    if (tanggalSelesai && val && tanggalSelesai < val) {
      setTanggalSelesai(val);
    }
  }

  function handleTanggalSelesaiChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value;
    if (tanggalMulai && val && val < tanggalMulai) {
      setTanggalSelesai(tanggalMulai);
      return;
    }
    setTanggalSelesai(val);
  }

  function kirim(formData: FormData) {
    setError(null);
    if (tanggalMulai && tanggalSelesai && tanggalSelesai < tanggalMulai) {
      setError("Tanggal selesai tidak boleh lebih awal dari tanggal mulai");
      return;
    }
    startTransition(async () => {
      const hasil = await buatKegiatanAction(formData);
      if (!hasil.ok) {
        setError(hasil.error);
        return;
      }
      formRef.current?.reset();
      setTanggalMulai("");
      setTanggalSelesai("");
      setOpen(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="size-4" /> Buat Kegiatan
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Buat Kegiatan Asesmen</DialogTitle>
          <DialogDescription>
            Kegiatan hanya wadah batch — jabatan target, metode & bobot, dan peserta diatur belakangan lewat satu
            atau lebih Target Jabatan setelah kegiatan ini dibuat.
          </DialogDescription>
        </DialogHeader>
        <form ref={formRef} action={kirim} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="judul">Judul Kegiatan</Label>
            <Input
              id="judul"
              name="judul"
              placeholder="Uji Kompetensi Manajerial dan Sosial Kultural"
              required
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="tujuan">Tujuan</Label>
            <Input id="tujuan" name="tujuan" placeholder="Opsional" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="tanggalMulai">Tanggal Mulai</Label>
              <Input
                id="tanggalMulai"
                name="tanggalMulai"
                type="date"
                value={tanggalMulai}
                onChange={handleTanggalMulaiChange}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="tanggalSelesai">Tanggal Selesai</Label>
              <Input
                id="tanggalSelesai"
                name="tanggalSelesai"
                type="date"
                min={tanggalMulai || undefined}
                value={tanggalSelesai}
                onChange={handleTanggalSelesaiChange}
              />
            </div>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Menyimpan..." : "Simpan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
