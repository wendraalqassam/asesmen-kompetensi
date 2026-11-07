"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Download, FileSpreadsheet } from "lucide-react";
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
import { importPesertaBanyakAction, previewImportPesertaAction } from "@/features/peserta/actions";
import type { BarisPreviewImport, HasilImportBanyak } from "@/features/peserta/service";

const LABEL_STATUS: Record<BarisPreviewImport["status"], string> = {
  valid: "Valid",
  duplikat: "Duplikat",
  error: "Error",
};
const VARIAN_STATUS: Record<BarisPreviewImport["status"], "secondary" | "outline" | "destructive"> = {
  valid: "secondary",
  duplikat: "outline",
  error: "destructive",
};

type Tahap = "pilih" | "pratinjau" | "konfirmasi" | "hasil";

export function DialogImportPeserta({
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
  const [baris, setBaris] = useState<BarisPreviewImport[]>([]);
  const [dicentang, setDicentang] = useState<Set<number>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [hasil, setHasil] = useState<HasilImportBanyak | null>(null);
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
    setResetKey((k) => k + 1); // remount input file supaya nama file lama tidak lengket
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
      const res = await previewImportPesertaAction(kegiatanJabatanId, formData);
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
      const dipilih = baris.filter((b) => dicentang.has(b.baris));
      const res = await importPesertaBanyakAction(kegiatanId, kegiatanJabatanId, dipilih);
      if (!res.ok) {
        setError(res.error);
        setTahap("pratinjau");
        return;
      }
      setHasil(res.hasil);
      setTahap("hasil");
    });
  }

  return (
    <Dialog open={open} onOpenChange={(v) => (v ? setOpen(true) : tutupDanReset(false))}>
      <DialogTrigger asChild>
        <Button variant="outline" disabled={disabled}>
          <FileSpreadsheet className="size-4" /> Import Excel
        </Button>
      </DialogTrigger>
      {open && (
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Import Peserta dari Excel</DialogTitle>
            <DialogDescription>
              {tahap === "pilih" && "Unggah file Excel (.xlsx) berisi daftar peserta — akan ditampilkan pratinjau dulu sebelum benar-benar disimpan."}
              {tahap === "pratinjau" && "Periksa hasil baca file — centang baris yang mau diimpor, lalu klik Import."}
              {tahap === "konfirmasi" && "Konfirmasi sekali lagi sebelum data benar-benar disimpan."}
              {tahap === "hasil" && "Import selesai diproses."}
            </DialogDescription>
          </DialogHeader>

          {tahap === "pilih" && (
            <div className="flex flex-col gap-4">
              <Button variant="outline" size="sm" asChild className="self-start">
                <a href="/api/peserta/template" download>
                  <Download className="size-4" /> Unduh Template Excel
                </a>
              </Button>
              <div className="flex flex-col gap-2">
                <Label htmlFor="file-import-peserta">File Excel</Label>
                <Input
                  id="file-import-peserta"
                  key={resetKey}
                  type="file"
                  accept=".xlsx"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
                <p className="text-xs text-muted-foreground">
                  Kolom NIP wajib berformat Teks di Excel (bukan Angka) supaya 18 digitnya tidak berubah.
                </p>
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
              <div className="max-h-96 overflow-auto rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-8 pl-4">
                        <Checkbox checked={semuaTercentang} onCheckedChange={(v) => toggleSemua(v === true)} />
                      </TableHead>
                      <TableHead>Nama Peserta</TableHead>
                      <TableHead>NIP</TableHead>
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
                        <TableCell className="font-medium">{b.nama || "-"}</TableCell>
                        <TableCell className="font-mono text-xs">{b.nip || "-"}</TableCell>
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
                {dicentang.size} dari {barisBisaDicentang.length} baris yang bisa diimpor dipilih (
                {baris.filter((b) => b.status === "duplikat").length} duplikat, {baris.filter((b) => b.status === "error").length}{" "}
                error — keduanya tidak bisa diimpor dari sini).
              </p>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <DialogFooter>
                <Button variant="outline" onClick={() => setTahap("pilih")}>
                  Kembali
                </Button>
                <Button onClick={() => setTahap("konfirmasi")} disabled={dicentang.size === 0}>
                  Import ({dicentang.size})
                </Button>
              </DialogFooter>
            </div>
          )}

          {tahap === "konfirmasi" && (
            <div className="flex flex-col gap-4">
              <p className="text-sm">
                Impor <strong>{dicentang.size}</strong> peserta yang dicentang ke Target Jabatan ini?
              </p>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <DialogFooter>
                <Button variant="outline" onClick={() => setTahap("pratinjau")} disabled={pendingImport}>
                  Batal
                </Button>
                <Button onClick={jalankanImport} disabled={pendingImport}>
                  {pendingImport ? "Mengimpor..." : "Ya, Impor Sekarang"}
                </Button>
              </DialogFooter>
            </div>
          )}

          {tahap === "hasil" && hasil && (
            <div className="flex flex-col gap-4">
              <p className="text-sm">
                <strong>{hasil.berhasil}</strong> peserta berhasil diimpor.
                {hasil.gagal.length > 0 && (
                  <>
                    {" "}
                    <strong>{hasil.gagal.length}</strong> baris gagal:
                  </>
                )}
              </p>
              {hasil.gagal.length > 0 && (
                <div className="max-h-48 overflow-auto rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="pl-4">Baris</TableHead>
                        <TableHead>NIP</TableHead>
                        <TableHead className="pr-4">Kenapa Gagal</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {hasil.gagal.map((g) => (
                        <TableRow key={g.baris}>
                          <TableCell className="pl-4">{g.baris}</TableCell>
                          <TableCell className="font-mono text-xs">{g.nip}</TableCell>
                          <TableCell className="pr-4 text-xs text-destructive">{g.pesan}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
              <DialogFooter>
                <Button onClick={() => tutupDanReset(true)}>Selesai</Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      )}
    </Dialog>
  );
}
