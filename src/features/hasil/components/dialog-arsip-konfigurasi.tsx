"use client";

import { Fragment, useState } from "react";
import { Archive } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { KategoriKompetensi } from "@/generated/prisma/client";
import { LABEL_KATEGORI_KOMPETENSI } from "@/features/master/components/badge-kategori-kompetensi";
import type { SnapshotKonfigurasiJabatan } from "@/features/hasil/service";

interface Props {
  namaJabatan: string;
  dibuatPada: string;
  dibuatOlehNama: string | null;
  data: SnapshotKonfigurasiJabatan;
}

const URUTAN_KATEGORI: KategoriKompetensi[] = ["manajerial", "sosial_kultural", "teknis"];
const HURUF = "ABCDEFGHIJ";

/**
 * Tampilan baca-saja arsip konfigurasi (bobot per sel, kompetensi & metode,
 * skala nilai, roster peserta) Target Jabatan persis seperti saat difinal-
 * kan terakhir kali — lihat model KegiatanJabatanSnapshot di schema.prisma.
 * Beda dari Rekap Hasil (yang menampilkan ANGKA hasil final): ini menjawab
 * "pengaturan apa yang menghasilkan angka itu".
 */
export function DialogArsipKonfigurasi({ namaJabatan, dibuatPada, dibuatOlehNama, data }: Props) {
  const [open, setOpen] = useState(false);

  const kelompok = URUTAN_KATEGORI.map((kategori) => ({
    kategori,
    kompetensi: data.kompetensi.filter((k) => k.kategori === kategori),
  })).filter((g) => g.kompetensi.length > 0);

  const totalPerKompetensi = Object.fromEntries(
    data.kompetensi.map((k) => [
      k.kode,
      data.bobot.filter((b) => b.kompetensiKode === k.kode).reduce((t, b) => t + b.bobot, 0),
    ]),
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Archive className="size-4" /> Arsip Konfigurasi
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Arsip Konfigurasi — {namaJabatan}</DialogTitle>
          <DialogDescription>
            Diarsipkan pada {new Date(dibuatPada).toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short" })}
            {dibuatOlehNama && <> oleh {dibuatOlehNama}</>}. Rekaman pengaturan persis saat Target Jabatan ini
            difinalisasi — tidak ikut berubah walau Master Data diedit belakangan.
          </DialogDescription>
        </DialogHeader>

        <div className="flex max-h-[70vh] flex-col gap-6 overflow-y-auto pr-1">
          <section>
            <h3 className="mb-2 text-sm font-semibold">Bobot Penilaian</h3>
            <div className="overflow-x-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12 pl-4">No.</TableHead>
                    <TableHead>Kompetensi</TableHead>
                    <TableHead className="text-center">Level</TableHead>
                    {data.metode.map((m) => (
                      <TableHead key={m.kode} className="text-center" title={m.nama}>
                        {m.kode}
                      </TableHead>
                    ))}
                    <TableHead className="pr-4 text-center">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {kelompok.map((g, i) => (
                    <Fragment key={g.kategori}>
                      <TableRow className="bg-muted/40 hover:bg-muted/40">
                        <TableCell colSpan={4 + data.metode.length} className="pl-4 font-semibold">
                          {HURUF[i]}. {LABEL_KATEGORI_KOMPETENSI[g.kategori].toUpperCase()}
                        </TableCell>
                      </TableRow>
                      {g.kompetensi.map((k, idx) => {
                        const total = totalPerKompetensi[k.kode] ?? 0;
                        return (
                          <TableRow key={k.kode}>
                            <TableCell className="pl-4 text-muted-foreground">{idx + 1}</TableCell>
                            <TableCell className="font-medium">{k.nama}</TableCell>
                            <TableCell className="text-center text-muted-foreground">{k.levelStandar ?? "-"}</TableCell>
                            {data.metode.map((m) => {
                              const sel = data.bobot.find((b) => b.metodeKode === m.kode && b.kompetensiKode === k.kode);
                              return (
                                <TableCell key={m.kode} className="text-center text-muted-foreground">
                                  {sel ? `${sel.bobot}%` : "-"}
                                </TableCell>
                              );
                            })}
                            <TableCell
                              className={cn("pr-4 text-center font-medium", total !== 100 && "text-destructive")}
                            >
                              {total}%
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </Fragment>
                  ))}
                </TableBody>
              </Table>
            </div>
          </section>

          {data.skalaNilai.length > 0 && (
            <section>
              <h3 className="mb-2 text-sm font-semibold">Skala Nilai</h3>
              <div className="flex flex-col gap-3">
                {data.skalaNilai.map((s) => (
                  <div key={s.nama} className="rounded-md border p-3">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium">{s.nama}</span>
                      {s.kompetensi.map((kode) => (
                        <Badge key={kode} variant="outline" className="text-[10px]">
                          {kode}
                        </Badge>
                      ))}
                    </div>
                    <ul className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted-foreground sm:grid-cols-3">
                      {s.opsi.map((o) => (
                        <li key={o.urutan} className="flex justify-between gap-2">
                          <span>{o.label}</span>
                          <span className="font-mono">{o.skor}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section>
            <h3 className="mb-2 text-sm font-semibold">Roster Peserta ({data.peserta.length})</h3>
            <div className="overflow-x-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12 pl-4">No.</TableHead>
                    <TableHead>NIP</TableHead>
                    <TableHead>Nama</TableHead>
                    <TableHead className="pr-4">Jabatan Saat Ini</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.peserta.map((p, i) => (
                    <TableRow key={p.nip}>
                      <TableCell className="pl-4 text-muted-foreground">{p.noUrut ?? i + 1}</TableCell>
                      <TableCell className="font-mono text-muted-foreground">{p.nip}</TableCell>
                      <TableCell className="font-medium">{p.nama}</TableCell>
                      <TableCell className="pr-4 text-muted-foreground">{p.jabatanSaatIni ?? "-"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}
