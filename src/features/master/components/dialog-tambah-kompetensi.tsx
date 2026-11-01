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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { buatKompetensiAction } from "@/features/master/actions";
import { LABEL_KATEGORI_KOMPETENSI } from "@/features/master/components/badge-kategori-kompetensi";

export function DialogTambahKompetensi() {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [kategori, setKategori] = useState("manajerial");
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  function kirim(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const hasil = await buatKompetensiAction(formData);
      if (!hasil.ok) {
        setError(hasil.error);
        return;
      }
      formRef.current?.reset();
      setKategori("manajerial");
      setOpen(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Plus className="size-4" /> Tambah Kompetensi
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tambah Kompetensi</DialogTitle>
          <DialogDescription>
            Kompetensi baru langsung berstatus aktif dan tersedia sbg pilihan Kompetensi Simulasi di Target Jabatan
            baru — Target Jabatan yang sudah ada tidak ikut berubah.
          </DialogDescription>
        </DialogHeader>
        <form ref={formRef} action={kirim} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="kode">Kode</Label>
            <Input id="kode" name="kode" required maxLength={20} placeholder="mis. ORG" />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="nama">Nama</Label>
            <Input id="nama" name="nama" required minLength={3} maxLength={200} placeholder="mis. Orientasi pada Organisasi" />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="kategori">Kategori</Label>
            {/* Select shadcn (Radix) tidak menulis ke FormData sendiri —
                disinkronkan manual lewat hidden input. */}
            <input type="hidden" name="kategori" value={kategori} />
            <Select value={kategori} onValueChange={setKategori}>
              <SelectTrigger id="kategori" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(LABEL_KATEGORI_KOMPETENSI).map(([nilai, label]) => (
                  <SelectItem key={nilai} value={nilai}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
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
