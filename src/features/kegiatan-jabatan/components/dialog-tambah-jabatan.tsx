"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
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
import { buatKegiatanJabatanAction } from "@/features/kegiatan-jabatan/actions";

export function DialogTambahJabatan({ kegiatanId }: { kegiatanId: string }) {
  const [open, setOpen] = useState(false);
  const [daftarNama, setDaftarNama] = useState<string[]>([""]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onOpenChange(v: boolean) {
    setOpen(v);
    if (!v) {
      setDaftarNama([""]);
      setError(null);
    }
  }

  function ubahNama(index: number, nilai: string) {
    setDaftarNama((prev) => prev.map((item, idx) => (idx === index ? nilai : item)));
  }

  function tambahBaris() {
    setDaftarNama((prev) => [...prev, ""]);
  }

  function hapusBaris(index: number) {
    setDaftarNama((prev) => prev.filter((_, idx) => idx !== index));
  }

  function simpan(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const namaBersih = daftarNama.map((n) => n.trim()).filter((n) => n.length > 0);

    if (namaBersih.length === 0) {
      setError("Nama jabatan tidak boleh kosong");
      return;
    }

    for (const nama of namaBersih) {
      if (nama.length < 3) {
        setError(`Nama jabatan "${nama}" minimal 3 karakter`);
        return;
      }
    }

    startTransition(async () => {
      const hasil = await buatKegiatanJabatanAction(kegiatanId, { namaJabatan: namaBersih });
      if (!hasil.ok) {
        setError(hasil.error);
        return;
      }
      setDaftarNama([""]);
      setOpen(false);
    });
  }

  const jumlahTerisi = daftarNama.filter((n) => n.trim().length > 0).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="size-4" /> Tambah Target Jabatan
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Tambah Target Jabatan</DialogTitle>
          <DialogDescription>
            Level Standar, metode & bobot, serta kompetensi simulasi diisi otomatis dari nilai default dan dapat
            diubah dari halaman Target Jabatan ini setelah dibuat.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={simpan} className="flex flex-col gap-4">
          <div className="flex max-h-[50vh] flex-col gap-3 overflow-y-auto pr-1">
            {daftarNama.map((nama, index) => (
              <div key={index} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor={`namaJabatan-${index}`}>
                    {daftarNama.length > 1 ? `Nama Jabatan #${index + 1}` : "Nama Jabatan"}
                  </Label>
                  {daftarNama.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-6 text-muted-foreground hover:text-destructive"
                      onClick={() => hapusBaris(index)}
                      title="Hapus baris ini"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  )}
                </div>
                <Input
                  id={`namaJabatan-${index}`}
                  value={nama}
                  onChange={(e) => ubahNama(index, e.target.value)}
                  placeholder={
                    index === 0
                      ? "Kepala Biro Akademik dan Kemahasiswaan"
                      : "Nama jabatan lainnya..."
                  }
                  required={index === 0}
                  autoFocus={index === daftarNama.length - 1 && index > 0}
                />
              </div>
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={tambahBaris}
            className="w-full border-dashed"
          >
            <Plus className="mr-1.5 size-4" /> Tambah Jabatan Lainnya
          </Button>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={pending}
            >
              Batal
            </Button>
            <Button type="submit" disabled={pending}>
              {pending
                ? "Menyimpan..."
                : jumlahTerisi > 1
                  ? `Simpan (${jumlahTerisi} Jabatan)`
                  : "Simpan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
