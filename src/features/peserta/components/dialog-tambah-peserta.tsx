"use client";

import { useRef, useState, useTransition } from "react";
import { UserPlus } from "lucide-react";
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
import { tambahPesertaAction } from "@/features/peserta/actions";

export function DialogTambahPeserta({
  kegiatanId,
  kegiatanJabatanId,
  disabled,
}: {
  kegiatanId: string;
  kegiatanJabatanId: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [jenisKelamin, setJenisKelamin] = useState("");
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  function kirim(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const hasil = await tambahPesertaAction(kegiatanId, kegiatanJabatanId, formData);
      if (!hasil.ok) {
        setError(hasil.error);
        return;
      }
      formRef.current?.reset();
      setJenisKelamin("");
      setOpen(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" disabled={disabled}>
          <UserPlus className="size-4" /> Tambah Peserta
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Tambah Peserta</DialogTitle>
          <DialogDescription>
            NIP yang sudah pernah terdaftar pada Target Jabatan lain akan dipakai ulang datanya.
          </DialogDescription>
        </DialogHeader>
        <form ref={formRef} action={kirim} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="nip">NIP</Label>
              <Input
                id="nip"
                name="nip"
                required
                inputMode="numeric"
                pattern="\d{18}"
                maxLength={18}
                placeholder="18 digit angka"
                title="NIP harus 18 digit angka (format NIP PNS)"
              />
              <p className="text-xs text-muted-foreground">Format NIP PNS, 18 digit angka.</p>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="nama">Nama</Label>
              <Input id="nama" name="nama" required minLength={3} maxLength={200} placeholder="Nama Asesi" />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="jabatanSaatIni">Jabatan Saat Ini</Label>
              <Input id="jabatanSaatIni" name="jabatanSaatIni" placeholder="mis. Pustakawan Ahli Madya" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="jabatanTarget">Jabatan Target</Label>
              <Input id="jabatanTarget" name="jabatanTarget" placeholder="mis. Asesor SDM Aparatur Ahli Madya" />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pangkatGolongan">Pangkat/Golongan</Label>
              <Input id="pangkatGolongan" name="pangkatGolongan" placeholder="mis. Pembina Tk. I / (IV/b)" />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pendidikanTerakhir">Pendidikan Terakhir</Label>
              <Input id="pendidikanTerakhir" name="pendidikanTerakhir" placeholder="mis. S2 Ilmu Perpustakaan" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="jenisKelamin">Jenis Kelamin</Label>
              {/* Select shadcn (Radix) tidak menulis ke FormData sendiri —
                  disinkronkan manual lewat hidden input. */}
              <input type="hidden" name="jenisKelamin" value={jenisKelamin} />
              <Select value={jenisKelamin} onValueChange={setJenisKelamin}>
                <SelectTrigger id="jenisKelamin" className="w-full">
                  <SelectValue placeholder="Pilih..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="laki_laki">Laki-laki</SelectItem>
                  <SelectItem value="perempuan">Perempuan</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="unitKerja">Unit Kerja/Satuan Kerja</Label>
              <Input id="unitKerja" name="unitKerja" placeholder="mis. UPA Perpustakaan" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="unitOrganisasiInduk">Unit Organisasi Induk</Label>
              <Input id="unitOrganisasiInduk" name="unitOrganisasiInduk" placeholder="mis. Universitas ..." />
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
