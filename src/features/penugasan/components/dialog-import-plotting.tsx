"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Download, FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { importPlottingBanyakAction, previewImportPlottingAction } from "@/features/penugasan/actions";
import type { BarisPreviewImportPlotting } from "@/features/penugasan/service";

const LABEL_STATUS: Record<BarisPreviewImportPlotting["status"], string> = {
  valid: "Valid",
  duplikat: "Duplikat",
  error: "Error",
};

const VARIAN_STATUS: Record<BarisPreviewImportPlotting["status"], "secondary" | "outline" | "destructive"> = {
  valid: "secondary",
  duplikat: "outline",
  error: "destructive",
};

type Tahap = "pilih" | "pratinjau" | "konfirmasi" | "hasil";

const LANGKAH: Record<Tahap, { nomor: number; label: string }> = {
  pilih: { nomor: 1, label: "Pilih File" },
  pratinjau: { nomor: 2, label: "Periksa & Pilih Baris" },
  konfirmasi: { nomor: 3, label: "Konfirmasi" },
  hasil: { nomor: 4, label: "Selesai" },
};
const TOTAL_LANGKAH = 4;

export function DialogImportPlotting({
  kegiatanId,
  kegiatanJabatanId,
  disabled,
}: {
  kegiatanId: string;
  kegiatanJabatanId: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [tahap, setTahap] = useState<Tahap>("pilih");
  const [file, setFile] = useState<File | null>(null);
  const [baris, setBaris] = useState<BarisPreviewImportPlotting[]>([]);
  const [dicentang, setDicentang] = useState<Set<number>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [hasil, setHasil] = useState<{ totalPeserta: number; totalPenugasan: number } | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [pendingPratinjau, startPratinjau] = useTransition();
  const [pendingImport, startImport] = useTransition();
  const router = useRouter();

  function tutupDanReset(sudahImpor: boolean) {
    setOpen(false);
    setTahap("pilih");
    setFile(null);
    setBaris([]);
    setDicentang(new Set());
    setError(null);
    setHasil(null);
    setResetKey((k) => k + 1);
    if (sudahImpor) router.refresh();
  }

  function pratinjau() {
    if (!file) {
      setError("Pilih file Excel (.xlsx) terlebih dahulu");
      return;
    }
    setError(null);
    startPratinjau(async () => {
      const formData = new FormData();
      formData.set("file", file);
      const res = await previewImportPlottingAction(kegiatanJabatanId, formData);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setBaris(res.baris);
      setDicentang(new Set(res.baris.filter((b) => b.bisaDicentang).map((b) => b.baris)));
      setTahap("pratinjau");
    });
  }

  function toggleBaris(nomor: number, dipilih: boolean) {
    setDicentang((prev) => {
      const next = new Set(prev);
      if (dipilih) next.add(nomor);
      else next.delete(nomor);
      return next;
    });
  }

  const barisBisaDicentang = baris.filter((b) => b.bisaDicentang);
  const semuaTercentang = barisBisaDicentang.length > 0 && barisBisaDicentang.every((b) => dicentang.has(b.baris));

  function toggleSemua(dipilih: boolean) {
    setDicentang(dipilih ? new Set(barisBisaDicentang.map((b) => b.baris)) : new Set());
  }

  function jalankanImport() {
    setError(null);
    startImport(async () => {
      const dipilih = baris
        .filter((b) => dicentang.has(b.baris) && b.kegiatanPesertaId)
        .map((b) => ({
          kegiatanPesertaId: b.kegiatanPesertaId!,
          plotting: b.plotting.map((p) => ({ metodeId: p.metodeId, asesorId: p.asesorId })),
        }));

      const res = await importPlottingBanyakAction(kegiatanId, kegiatanJabatanId, dipilih);
      if (!res.ok) {
        setError(res.error);
        setTahap("pratinjau");
        return;
      }
      toast.success("Penugasan asesor berhasil diterapkan");
      router.refresh();
      setHasil(res.hasil);
      setTahap("hasil");
    });
  }

  return (
    <Dialog open={open} onOpenChange={(v) => (v ? setOpen(true) : tutupDanReset(tahap === "hasil"))}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" disabled={disabled}>
          <FileSpreadsheet className="size-4" /> Import Penugasan Asesor dari Excel
        </Button>
      </DialogTrigger>
      {open && (
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Import Penugasan Asesor dari Excel</DialogTitle>
          <DialogDescription>
            {tahap === "pilih" &&
              "Unggah file Excel (.xlsx) berisi penugasan asesor — akan ditampilkan pratinjau dulu sebelum disimpan."}
            {tahap === "pratinjau" &&
              "Periksa hasil baca file — centang baris yang mau diimpor, lalu lanjutkan ke konfirmasi."}
            {tahap === "konfirmasi" && "Konfirmasi sebelum data penugasan asesor benar-benar diterapkan."}
            {tahap === "hasil" && "Import penugasan asesor selesai diproses."}
          </DialogDescription>
        </DialogHeader>

        <div className="-mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">
            Langkah {LANGKAH[tahap].nomor}/{TOTAL_LANGKAH}: {LANGKAH[tahap].label}
          </span>
          <div className="flex flex-1 items-center gap-1">
            {Array.from({ length: TOTAL_LANGKAH }, (_, i) => (
              <div
                key={i}
                className={`h-1 flex-1 rounded-full ${i < LANGKAH[tahap].nomor ? "bg-primary" : "bg-muted"}`}
              />
            ))}
          </div>
        </div>

        {tahap === "pilih" && (
          <div className="flex flex-col gap-4">
            <Button variant="outline" size="sm" asChild className="self-start">
              <a href={`/api/kegiatan/${kegiatanId}/jabatan/${kegiatanJabatanId}/plotting/template`} download>
                <Download className="size-4" /> Unduh Template Excel
              </a>
            </Button>
            <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
              <li>
                Template Excel sudah memuat <strong>seluruh peserta</strong> pada Target Jabatan ini beserta plotting
                yang sudah ada saat ini.
              </li>
              <li>
                Pada kolom tiap metode simulasi, tersedia <strong>dropdown nama asesor</strong> yang dapat dipilih
                langsung di Excel.
              </li>
              <li>
                Sistem juga menerima input berupa <strong>Nama Asesor</strong> maupun <strong>Email/Username</strong>.
              </li>
              <li>Kosongkan sel jika peserta belum ingin diplot atau penugasannya dibatalkan.</li>
            </ul>
            <div className="flex flex-col gap-2">
              <Label htmlFor="file-import-plotting">Pilih File Excel (.xlsx)</Label>
              <Input
                id="file-import-plotting"
                key={resetKey}
                type="file"
                accept=".xlsx"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
              {file && <p className="text-xs text-muted-foreground">Dipilih: {file.name}</p>}
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <DialogFooter>
              <Button onClick={pratinjau} disabled={pendingPratinjau || !file}>
                {pendingPratinjau ? "Membaca file..." : "Pratinjau"}
              </Button>
            </DialogFooter>
          </div>
        )}

        {tahap === "pratinjau" && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge variant="secondary">{baris.filter((b) => b.status === "valid").length} Valid</Badge>
              <Badge variant="outline">{baris.filter((b) => b.status === "duplikat").length} Duplikat</Badge>
              <Badge variant="destructive">{baris.filter((b) => b.status === "error").length} Error</Badge>
              <span className="text-muted-foreground">
                dari {baris.length} baris terbaca. Baris error tidak dapat diimpor (periksa kolom Keterangan).
              </span>
            </div>
            <div className="max-h-96 overflow-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-8 pl-4">
                      <Checkbox checked={semuaTercentang} onCheckedChange={(v) => toggleSemua(v === true)} />
                    </TableHead>
                    <TableHead>Nama Peserta</TableHead>
                    <TableHead>NIP</TableHead>
                    <TableHead>Plotting Metode &amp; Asesor</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="pr-4">Keterangan</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {baris.map((b) => (
                    <TableRow key={b.baris} className={!b.bisaDicentang ? "opacity-60" : undefined}>
                      <TableCell className="pl-4">
                        {b.bisaDicentang && (
                          <Checkbox
                            checked={dicentang.has(b.baris)}
                            onCheckedChange={(v) => toggleBaris(b.baris, v === true)}
                          />
                        )}
                      </TableCell>
                      <TableCell className="font-medium text-xs">{b.nama || "-"}</TableCell>
                      <TableCell className="font-mono text-xs">{b.nip || "-"}</TableCell>
                      <TableCell className="text-xs">
                        {b.plotting.length > 0 ? (
                          <div className="flex flex-col gap-0.5">
                            {b.plotting.map((p) => (
                              <div key={p.metodeId} className="flex items-center gap-1.5">
                                <span className="text-muted-foreground">{p.metodeNama}:</span>
                                <span className={p.asesorNama ? "font-medium" : "italic text-muted-foreground"}>
                                  {p.asesorNama ?? "Belum diplot"}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          "-"
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={VARIAN_STATUS[b.status]}>{LABEL_STATUS[b.status]}</Badge>
                      </TableCell>
                      <TableCell className="pr-4 text-xs text-muted-foreground">{b.pesan ?? "-"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <p className="text-xs text-muted-foreground">
              {dicentang.size} dari {barisBisaDicentang.length} baris valid dipilih untuk diimpor.
            </p>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <DialogFooter>
              <Button variant="outline" onClick={() => setTahap("pilih")}>
                Kembali
              </Button>
              <Button onClick={() => setTahap("konfirmasi")} disabled={dicentang.size === 0}>
                Lanjut ke Konfirmasi ({dicentang.size})
              </Button>
            </DialogFooter>
          </div>
        )}

        {tahap === "konfirmasi" && (
          <div className="flex flex-col gap-4">
            <div className="rounded-md border p-4 text-sm">
              <p className="font-semibold">Konfirmasi Import Penugasan Asesor</p>
              <p className="mt-2 text-muted-foreground text-xs leading-relaxed">
                Anda akan menerapkan penugasan asesor untuk <strong>{dicentang.size} peserta</strong> yang dipilih. Data
                penugasan asesor sebelumnya untuk peserta dan metode tersebut akan diperbarui sesuai isi file Excel.
              </p>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <DialogFooter>
              <Button variant="outline" onClick={() => setTahap("pratinjau")} disabled={pendingImport}>
                Kembali
              </Button>
              <Button onClick={jalankanImport} disabled={pendingImport}>
                {pendingImport ? "Menerapkan Penugasan..." : "Ya, Terapkan Penugasan"}
              </Button>
            </DialogFooter>
          </div>
        )}

        {tahap === "hasil" && (
          <div className="flex flex-col items-center gap-4 py-4 text-center">
            <CheckCircle2 className="size-12 text-green-600" />
            <div className="space-y-1">
              <h3 className="font-semibold text-lg">Penugasan Asesor Berhasil Disimpan</h3>
              <p className="text-xs text-muted-foreground">
                Berhasil memperbarui penugasan untuk {hasil?.totalPeserta ?? 0} peserta ({hasil?.totalPenugasan ?? 0}{" "}
                penugasan metode).
              </p>
            </div>
            <DialogFooter className="w-full sm:justify-center">
              <Button onClick={() => tutupDanReset(true)}>Selesai</Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
      )}
    </Dialog>
  );
}

