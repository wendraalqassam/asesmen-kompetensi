"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ExternalLink, FileText, FileUp } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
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

export interface PesertaUntukUploadDokumen {
  id: string;
  nip: string;
  nama: string;
  jabatanTarget: string | null;
  drhObjectKey?: string | null;
  drhNamaFile?: string | null;
  saciObjectKey?: string | null;
  saciNamaFile?: string | null;
}

export function DialogUploadDokumenPeserta({
  kegiatanId,
  kegiatanJabatanId,
  namaJabatanDefault,
  peserta,
  terkunci,
}: {
  kegiatanId: string;
  kegiatanJabatanId: string;
  namaJabatanDefault?: string;
  peserta: PesertaUntukUploadDokumen;
  terkunci: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();

  const jabatanLabel = (peserta.jabatanTarget?.trim() || namaJabatanDefault?.trim() || "Jabatan Target")
    .replace(/[\\/:*?"<>|\r\n\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const namaLabel = (peserta.nama.trim() || "Peserta")
    .replace(/[\\/:*?"<>|\r\n\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const namaOtomatisDrh = `DRH_${jabatanLabel}_${namaLabel}.pdf`;
  const namaOtomatisSaci = `SACI_${jabatanLabel}_${namaLabel}.pdf`;

  const adaDrh = Boolean(peserta.drhObjectKey);
  const adaSaci = Boolean(peserta.saciObjectKey);

  async function kirim(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!formRef.current) return;
    const formData = new FormData(formRef.current);
    const fileDrh = formData.get("fileDrh");
    const fileSaci = formData.get("fileSaci");
    const adaFileDrh = fileDrh instanceof File && fileDrh.size > 0;
    const adaFileSaci = fileSaci instanceof File && fileSaci.size > 0;

    if (!adaFileDrh && !adaFileSaci) {
      setError("Pilih minimal satu file PDF (DRH atau SACI) untuk diunggah");
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const res = await fetch(`/api/peserta/${peserta.id}/dokumen?kegiatanJabatanId=${kegiatanJabatanId}`, {
        method: "POST",
        body: formData,
      });

      const data = await res.json().catch(() => null);

      if (res.ok && data?.ok) {
        toast.success(`Dokumen peserta ${peserta.nama} berhasil diunggah`);
        formRef.current?.reset();
        setOpen(false);
        router.refresh();
      } else {
        if (res.status === 413) {
          setError("Ukuran file terlalu besar melebihi batas maksimal server (100 MB)");
        } else {
          setError(data?.error || `Gagal mengunggah dokumen (HTTP ${res.status})`);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Koneksi terputus saat mengunggah dokumen");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          disabled={terkunci}
          title={
            terkunci
              ? "Terkunci — Kegiatan sudah masuk tahap Review/Final"
              : "Upload / Kelola Dokumen DRH & SACI"
          }
        >
          <FileUp className="size-4" />
        </Button>
      </DialogTrigger>
      {open && (
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload Dokumen DRH &amp; SACI</DialogTitle>
            <DialogDescription>
              Unggah dokumen PDF untuk <strong>{peserta.nama}</strong> ({peserta.nip}).
            </DialogDescription>
          </DialogHeader>

          <form ref={formRef} onSubmit={kirim} className="flex flex-col gap-3 min-w-0">
            {/* Blok Dokumen DRH */}
            <div className="rounded-lg border p-3 flex flex-col gap-2 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <FileText className="size-3.5 text-primary shrink-0" />
                  <Label htmlFor={`drh-${peserta.id}`} className="font-semibold text-xs">
                    Dokumen DRH
                  </Label>
                </div>
                {adaDrh ? (
                  <Badge variant="default" className="gap-1 text-[10px] h-5 px-1.5">
                    <CheckCircle2 className="size-2.5" /> Terunggah
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-[10px] h-5 px-1.5 text-muted-foreground">
                    Belum Ada
                  </Badge>
                )}
              </div>

              {adaDrh && (
                <div className="flex items-center justify-between gap-2 rounded-md bg-muted/50 px-2.5 py-1.5 text-xs min-w-0">
                  <span className="font-mono text-[11px] truncate min-w-0" title={peserta.drhNamaFile ?? namaOtomatisDrh}>
                    {peserta.drhNamaFile ?? namaOtomatisDrh}
                  </span>
                  <Button variant="outline" size="sm" asChild className="h-6 px-2 text-[11px] shrink-0">
                    <a
                      href={`/api/peserta/${peserta.id}/dokumen/drh?kegiatanJabatanId=${kegiatanJabatanId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ExternalLink className="size-3 mr-1" /> Lihat
                    </a>
                  </Button>
                </div>
              )}

              <div className="flex flex-col gap-1 min-w-0">
                <Input
                  id={`drh-${peserta.id}`}
                  name="fileDrh"
                  type="file"
                  accept=".pdf,application/pdf"
                  className="h-8 text-xs"
                />
                <p className="text-[10px] text-muted-foreground truncate" title={namaOtomatisDrh}>
                  Nama otomatis: <span className="font-mono">{namaOtomatisDrh}</span>
                </p>
              </div>
            </div>

            {/* Blok Dokumen SACI */}
            <div className="rounded-lg border p-3 flex flex-col gap-2 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <FileText className="size-3.5 text-primary shrink-0" />
                  <Label htmlFor={`saci-${peserta.id}`} className="font-semibold text-xs">
                    Dokumen SACI
                  </Label>
                </div>
                {adaSaci ? (
                  <Badge variant="default" className="gap-1 text-[10px] h-5 px-1.5">
                    <CheckCircle2 className="size-2.5" /> Terunggah
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-[10px] h-5 px-1.5 text-muted-foreground">
                    Belum Ada
                  </Badge>
                )}
              </div>

              {adaSaci && (
                <div className="flex items-center justify-between gap-2 rounded-md bg-muted/50 px-2.5 py-1.5 text-xs min-w-0">
                  <span className="font-mono text-[11px] truncate min-w-0" title={peserta.saciNamaFile ?? namaOtomatisSaci}>
                    {peserta.saciNamaFile ?? namaOtomatisSaci}
                  </span>
                  <Button variant="outline" size="sm" asChild className="h-6 px-2 text-[11px] shrink-0">
                    <a
                      href={`/api/peserta/${peserta.id}/dokumen/saci?kegiatanJabatanId=${kegiatanJabatanId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ExternalLink className="size-3 mr-1" /> Lihat
                    </a>
                  </Button>
                </div>
              )}

              <div className="flex flex-col gap-1 min-w-0">
                <Input
                  id={`saci-${peserta.id}`}
                  name="fileSaci"
                  type="file"
                  accept=".pdf,application/pdf"
                  className="h-8 text-xs"
                />
                <p className="text-[10px] text-muted-foreground truncate" title={namaOtomatisSaci}>
                  Nama otomatis: <span className="font-mono">{namaOtomatisSaci}</span>
                </p>
              </div>
            </div>

            {error && <p className="text-xs text-destructive">{error}</p>}

            <DialogFooter className="pt-1">
              <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)} disabled={loading}>
                Batal
              </Button>
              <Button type="submit" size="sm" disabled={loading}>
                {loading ? "Mengunggah..." : "Simpan Dokumen"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      )}
    </Dialog>
  );
}
