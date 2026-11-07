"use client";

import { useState } from "react";
import { ExternalLink, Eye, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const LABEL_JENIS_KELAMIN: Record<string, string> = { laki_laki: "Laki-laki", perempuan: "Perempuan" };

export interface DetailPeserta {
  id?: string;
  nama: string;
  nip: string;
  jabatanSaatIni: string | null;
  jabatanTarget: string | null;
  pangkatGolongan: string | null;
  pendidikanTerakhir: string | null;
  jenisKelamin: string | null;
  unitKerja: string | null;
  unitOrganisasiInduk: string | null;
  drhObjectKey?: string | null;
  drhNamaFile?: string | null;
  saciObjectKey?: string | null;
  saciNamaFile?: string | null;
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
export function DialogDetailPeserta({
  peserta,
  kegiatanJabatanId,
}: {
  peserta: DetailPeserta;
  kegiatanJabatanId?: string;
}) {
  const [open, setOpen] = useState(false);
  const queryJabatan = kegiatanJabatanId ? `?kegiatanJabatanId=${kegiatanJabatanId}` : "";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" title="Lihat detail peserta">
          <Eye className="size-4" />
        </Button>
      </DialogTrigger>
      {open && (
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

            {/* Dokumen DRH */}
            <div className="grid grid-cols-3 items-center gap-2 py-2.5">
              <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                <FileText className="size-3.5" /> Dokumen DRH
              </span>
              <div className="col-span-2 flex items-center justify-between gap-2">
                {peserta.drhObjectKey && peserta.id ? (
                  <>
                    <span className="font-mono text-xs truncate" title={peserta.drhNamaFile ?? undefined}>
                      {peserta.drhNamaFile ?? `DRH_${peserta.jabatanTarget ?? "Jabatan"}_${peserta.nama}.pdf`}
                    </span>
                    <Button variant="outline" size="sm" asChild className="h-7 px-2.5 text-xs shrink-0">
                      <a
                        href={`/api/peserta/${peserta.id}/dokumen/drh${queryJabatan}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <ExternalLink className="size-3 mr-1" /> Lihat Dokumen
                      </a>
                    </Button>
                  </>
                ) : (
                  <span className="text-xs italic text-muted-foreground">Belum diunggah</span>
                )}
              </div>
            </div>

            {/* Dokumen SACI */}
            <div className="grid grid-cols-3 items-center gap-2 py-2.5">
              <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                <FileText className="size-3.5" /> Dokumen SACI
              </span>
              <div className="col-span-2 flex items-center justify-between gap-2">
                {peserta.saciObjectKey && peserta.id ? (
                  <>
                    <span className="font-mono text-xs truncate" title={peserta.saciNamaFile ?? undefined}>
                      {peserta.saciNamaFile ?? `SACI_${peserta.jabatanTarget ?? "Jabatan"}_${peserta.nama}.pdf`}
                    </span>
                    <Button variant="outline" size="sm" asChild className="h-7 px-2.5 text-xs shrink-0">
                      <a
                        href={`/api/peserta/${peserta.id}/dokumen/saci${queryJabatan}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <ExternalLink className="size-3 mr-1" /> Lihat Dokumen
                      </a>
                    </Button>
                  </>
                ) : (
                  <span className="text-xs italic text-muted-foreground">Belum diunggah</span>
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}
