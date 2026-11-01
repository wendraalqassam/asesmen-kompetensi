"use client";

import { Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const LABEL_JENIS_KELAMIN: Record<string, string> = { laki_laki: "Laki-laki", perempuan: "Perempuan" };

export interface DetailPeserta {
  nama: string;
  nip: string;
  jabatanSaatIni: string | null;
  jabatanTarget: string | null;
  pangkatGolongan: string | null;
  pendidikanTerakhir: string | null;
  jenisKelamin: string | null;
  unitKerja: string | null;
  unitOrganisasiInduk: string | null;
}

function Baris({ label, nilai }: { label: string; nilai: string | null }) {
  return (
    <div className="grid grid-cols-3 gap-2 py-2">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="col-span-2 text-sm">{nilai || "-"}</span>
    </div>
  );
}

/** Tampilkan seluruh field identitas peserta (termasuk yang tidak muat di kolom tabel) — read-only. */
export function DialogDetailPeserta({ peserta }: { peserta: DetailPeserta }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" title="Lihat detail peserta">
          <Eye className="size-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{peserta.nama}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col divide-y">
          <Baris label="NIP" nilai={peserta.nip} />
          <Baris label="Jabatan Saat Ini" nilai={peserta.jabatanSaatIni} />
          <Baris label="Jabatan Target" nilai={peserta.jabatanTarget} />
          <Baris label="Pangkat/Golongan" nilai={peserta.pangkatGolongan} />
          <Baris label="Pendidikan Terakhir" nilai={peserta.pendidikanTerakhir} />
          <Baris
            label="Jenis Kelamin"
            nilai={peserta.jenisKelamin ? (LABEL_JENIS_KELAMIN[peserta.jenisKelamin] ?? peserta.jenisKelamin) : null}
          />
          <Baris label="Unit Kerja/Satuan Kerja" nilai={peserta.unitKerja} />
          <Baris label="Unit Organisasi Induk" nilai={peserta.unitOrganisasiInduk} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
