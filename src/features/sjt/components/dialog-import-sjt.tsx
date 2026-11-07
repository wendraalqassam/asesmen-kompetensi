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
import { importSkorSjtBanyakAction, previewImportSkorSjtAction } from "@/features/sjt/actions";
import type { BarisPreviewImportSjt, HasilImportSkorSjtBanyak } from "@/features/sjt/service";

const LABEL_STATUS: Record<BarisPreviewImportSjt["status"], string> = {
  valid: "Valid",
  duplikat: "Duplikat",
  error: "Error",
};
const VARIAN_STATUS: Record<BarisPreviewImportSjt["status"], "secondary" | "outline" | "destructive"> = {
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

export function DialogImportSjt({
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
  const [baris, setBaris] = useState<BarisPreviewImportSjt[]>([]);
  const [dicentang, setDicentang] = useState<Set<number>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [hasil, setHasil] = useState<HasilImportSkorSjtBanyak | null>(null);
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
      const res = await previewImportSkorSjtAction(kegiatanJabatanId, formData);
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
      const res = await importSkorSjtBanyakAction(kegiatanId, kegiatanJabatanId, dipilih);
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
          <DialogTitle>Import Skor SJT dari Excel</DialogTitle>
          <DialogDescription>
            {tahap === "pilih" &&
              "Unggah file Excel (.xlsx) berisi skor SJT — akan ditampilkan pratinjau dulu sebelum benar-benar disimpan."}
            {tahap === "pratinjau" && "Periksa hasil baca file — centang baris yang mau diimpor, lalu klik Import."}
            {tahap === "konfirmasi" && "Konfirmasi sekali lagi sebelum data benar-benar disimpan."}
            {tahap === "hasil" && "Import selesai diproses."}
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
              <a href={`/api/kegiatan/${kegiatanId}/jabatan/${kegiatanJabatanId}/sjt/template`} download>
                <Download className="size-4" /> Unduh Template Excel
              </a>
            </Button>
            <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
              <li>Template sudah terisi Nama Peserta &amp; NIP seluruh peserta Target Jabatan ini, plus skor yang sudah ada sebelumnya (kalau ada).</li>
              <li>Tinggal lengkapi/perbaiki kolom kompetensi (kode di header) — kosongkan sel yang belum ada nilainya.</li>
              <li>Kolom NIP wajib berformat Teks di Excel (jangan Angka), supaya tidak terpotong/berubah otomatis.</li>
              <li>Skor kompetensi harus angka 0–5. Baris dengan NIP yang tidak terdaftar akan ditandai error saat pratinjau.</li>
              <li>Peserta yang sudah punya skor sebelumnya akan DITIMPA dengan angka dari file ini — bukan digabung.</li>
            </ul>
            <div className="flex flex-col gap-2">
              <Label htmlFor="file-import-sjt">File Excel</Label>
              <Input
                id="file-import-sjt"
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
                dari {baris.length} baris terbaca — Duplikat: NIP sama muncul &gt;1x dalam file, cuma baris pertama
                yang dipakai. Error: tidak bisa diimpor sama sekali (lihat kolom Keterangan).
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
                    <TableHead>Skor</TableHead>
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
                      <TableCell>{b.nama || "-"}</TableCell>
                      <TableCell className="font-mono text-xs">{b.nip || "-"}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {b.skorTampil.length > 0 ? b.skorTampil.map((s) => `${s.kode}:${s.nilai}`).join(", ") : "-"}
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
              {dicentang.size} dari {barisBisaDicentang.length} baris yang bisa diimpor dipilih (
              {baris.filter((b) => b.status === "error").length} error — tidak bisa diimpor dari sini). Baris yang
              sudah punya skor sebelumnya akan ditimpa dengan angka dari file ini.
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
              Impor skor SJT <strong>{dicentang.size}</strong> baris yang dicentang ke Target Jabatan ini? Skor yang
              sudah ada sebelumnya akan ditimpa.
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
              <strong>{hasil.berhasil}</strong> baris skor SJT berhasil diimpor.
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
