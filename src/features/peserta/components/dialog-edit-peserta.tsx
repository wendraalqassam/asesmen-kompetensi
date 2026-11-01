"use client";

import { useRef, useState, useTransition } from "react";
import { Pencil } from "lucide-react";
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
import { ubahPesertaAction } from "@/features/peserta/actions";

export interface PesertaUntukEdit {
  id: string;
  nip: string;
  nama: string;
  jabatanSaatIni: string | null;
  jabatanTarget: string | null;
  pangkatGolongan: string | null;
  pendidikanTerakhir: string | null;
  jenisKelamin: string | null;
  unitKerja: string | null;
  unitOrganisasiInduk: string | null;
}

/** Edit data master peserta — memengaruhi semua Target Jabatan yang memakai NIP yang sama. */
export function DialogEditPeserta({
  kegiatanId,
  kegiatanJabatanId,
  peserta,
  terkunci,
}: {
  kegiatanId: string;
  kegiatanJabatanId: string;
  peserta: PesertaUntukEdit;
  /** Dikunci sejak status "berlangsung" — lihat features/kegiatan/service.ts pengaturanTerkunci. */
  terkunci: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [jenisKelamin, setJenisKelamin] = useState(peserta.jenisKelamin ?? "");
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  function kirim(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const hasil = await ubahPesertaAction(kegiatanId, kegiatanJabatanId, peserta.id, formData);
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
          title={terkunci ? "Terkunci — Target Jabatan ini sudah mulai berlangsung" : "Edit peserta"}
        >
          <Pencil className="size-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Edit Peserta</DialogTitle>
          <DialogDescription>
            Data ini master per NIP — perubahannya berlaku di semua Target Jabatan yang memakai peserta ini juga.
          </DialogDescription>
        </DialogHeader>
        <form ref={formRef} action={kirim} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-nip">NIP</Label>
              <Input
                id="edit-nip"
                name="nip"
                required
                inputMode="numeric"
                pattern="\d{18}"
                maxLength={18}
                defaultValue={peserta.nip}
                placeholder="18 digit angka"
                title="NIP harus 18 digit angka (format NIP PNS)"
              />
              <p className="text-xs text-muted-foreground">Format NIP PNS, 18 digit angka.</p>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-nama">Nama</Label>
              <Input id="edit-nama" name="nama" required minLength={3} maxLength={200} defaultValue={peserta.nama} />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-jabatanSaatIni">Jabatan Saat Ini</Label>
              <Input id="edit-jabatanSaatIni" name="jabatanSaatIni" defaultValue={peserta.jabatanSaatIni ?? ""} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-jabatanTarget">Jabatan Target</Label>
              <Input id="edit-jabatanTarget" name="jabatanTarget" defaultValue={peserta.jabatanTarget ?? ""} />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-pangkatGolongan">Pangkat/Golongan</Label>
              <Input id="edit-pangkatGolongan" name="pangkatGolongan" defaultValue={peserta.pangkatGolongan ?? ""} />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-pendidikanTerakhir">Pendidikan Terakhir</Label>
              <Input
                id="edit-pendidikanTerakhir"
                name="pendidikanTerakhir"
                defaultValue={peserta.pendidikanTerakhir ?? ""}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-jenisKelamin">Jenis Kelamin</Label>
              {/* Select shadcn (Radix) tidak menulis ke FormData sendiri —
                  disinkronkan manual lewat hidden input. */}
              <input type="hidden" name="jenisKelamin" value={jenisKelamin} />
              <Select value={jenisKelamin} onValueChange={setJenisKelamin}>
                <SelectTrigger id="edit-jenisKelamin" className="w-full">
                  <SelectValue placeholder="Pilih..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="laki_laki">Laki-laki</SelectItem>
                  <SelectItem value="perempuan">Perempuan</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-unitKerja">Unit Kerja/Satuan Kerja</Label>
              <Input id="edit-unitKerja" name="unitKerja" defaultValue={peserta.unitKerja ?? ""} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-unitOrganisasiInduk">Unit Organisasi Induk</Label>
              <Input id="edit-unitOrganisasiInduk" name="unitOrganisasiInduk" defaultValue={peserta.unitOrganisasiInduk ?? ""} />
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
