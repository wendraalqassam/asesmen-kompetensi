"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { BadgeKategoriKompetensi } from "@/features/master/components/badge-kategori-kompetensi";
import { DialogEditKamus } from "@/features/kamus-kompetensi/components/dialog-edit-kamus";
import type { KategoriKompetensi } from "@/generated/prisma/client";

interface ItemKompetensi {
  id: number;
  kode: string;
  nama: string;
  kategori: KategoriKompetensi;
  definisi: string | null;
  levels: {
    id: number;
    level: number;
    namaLevel: string | null;
    deskripsi: string;
    indikator: string[];
  }[];
}

interface Props {
  daftarKompetensi: ItemKompetensi[];
  isAdmin: boolean;
}

// Warna baris per level persis seperti format tabel acuan Excel
const WARNA_LEVEL: Record<number, string> = {
  1: "bg-[#bae6fd] text-slate-900 dark:bg-sky-950/80 dark:text-sky-100", // Biru muda
  2: "bg-[#fed7aa] text-slate-900 dark:bg-amber-950/80 dark:text-amber-100", // Coral / Peach
  3: "bg-[#bbf7d0] text-slate-900 dark:bg-emerald-950/80 dark:text-emerald-100", // Hijau muda
  4: "bg-[#fbcfe8] text-slate-900 dark:bg-pink-950/80 dark:text-pink-100", // Merah muda / Pink
  5: "bg-[#fef08a] text-slate-900 dark:bg-yellow-950/80 dark:text-yellow-100", // Kuning muda
};

function pisahKodeDanTeks(raw: string, level: number, index: number) {
  const match = raw.match(/^(\d+\.\d+\.?)\s*(.*)$/);
  if (match) {
    return { kode: match[1].endsWith(".") ? match[1] : `${match[1]}.`, teks: match[2] };
  }
  return { kode: `${level}.${index + 1}.`, teks: raw };
}

export function KamusKompetensiView({ daftarKompetensi, isAdmin }: Props) {
  const [cari, setCari] = useState("");
  const [kategoriFilter, setKategoriFilter] = useState<string>("semua");

  const hasilFilter = useMemo(() => {
    const q = cari.toLowerCase().trim();
    return daftarKompetensi.filter((k) => {
      if (kategoriFilter !== "semua" && k.kategori !== kategoriFilter) {
        return false;
      }
      if (!q) return true;

      const cocokNama = k.nama.toLowerCase().includes(q);
      const cocokKode = k.kode.toLowerCase().includes(q);
      const cocokDefinisi = k.definisi?.toLowerCase().includes(q) ?? false;
      const cocokIndikator = k.levels.some(
        (lvl) =>
          lvl.namaLevel?.toLowerCase().includes(q) ||
          lvl.deskripsi.toLowerCase().includes(q) ||
          lvl.indikator.some((ind) => ind.toLowerCase().includes(q)),
      );

      return cocokNama || cocokKode || cocokDefinisi || cocokIndikator;
    });
  }, [daftarKompetensi, cari, kategoriFilter]);

  return (
    <div className="flex flex-col gap-4">
      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-card p-3 rounded-xl border">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="Cari kompetensi, kode, deskripsi, atau butir indikator..."
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            className="pl-9 h-9"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <Button
            type="button"
            variant={kategoriFilter === "semua" ? "default" : "outline"}
            size="sm"
            className="h-9 text-xs"
            onClick={() => setKategoriFilter("semua")}
          >
            Semua
          </Button>
          <Button
            type="button"
            variant={kategoriFilter === "manajerial" ? "default" : "outline"}
            size="sm"
            className="h-9 text-xs"
            onClick={() => setKategoriFilter("manajerial")}
          >
            Manajerial
          </Button>
          <Button
            type="button"
            variant={kategoriFilter === "sosial_kultural" ? "default" : "outline"}
            size="sm"
            className="h-9 text-xs"
            onClick={() => setKategoriFilter("sosial_kultural")}
          >
            Sosial Kultural
          </Button>
          <Button
            type="button"
            variant={kategoriFilter === "teknis" ? "default" : "outline"}
            size="sm"
            className="h-9 text-xs"
            onClick={() => setKategoriFilter("teknis")}
          >
            Teknis
          </Button>
        </div>
      </div>

      {/* Info Bar */}
      <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
        <span>
          Menampilkan <strong>{hasilFilter.length}</strong> dari {daftarKompetensi.length} kompetensi
        </span>
        {cari && (
          <button
            type="button"
            onClick={() => setCari("")}
            className="hover:underline text-primary"
          >
            Bersihkan pencarian
          </button>
        )}
      </div>

      {/* Spreadsheet / Table Style View */}
      <div className="rounded-xl border border-slate-300 dark:border-slate-800 bg-card overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[12px]">
            <thead>
              <tr className="bg-[#cbd5e1] text-slate-900 dark:bg-slate-800 dark:text-slate-100 font-bold uppercase tracking-wider text-[12px] border-b border-slate-400 dark:border-slate-700">
                <th className="border border-slate-400 dark:border-slate-700 px-3 py-2.5 text-left w-[24%]">
                  KOMPETENSI
                </th>
                <th className="border border-slate-400 dark:border-slate-700 px-2 py-2.5 text-center w-[6%]">
                  LEVEL
                </th>
                <th className="border border-slate-400 dark:border-slate-700 px-3 py-2.5 text-left w-[28%]">
                  DESKRIPSI
                </th>
                <th className="border border-slate-400 dark:border-slate-700 px-2 py-2.5 text-center w-[6%]">
                  NO
                </th>
                <th className="border border-slate-400 dark:border-slate-700 px-3 py-2.5 text-left w-[36%]">
                  INDIKATOR
                </th>
              </tr>
            </thead>
            <tbody>
              {hasilFilter.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-muted-foreground">
                    Tidak ada kompetensi yang sesuai dengan kriteria pencarian.
                  </td>
                </tr>
              ) : (
                hasilFilter.map((kompetensi) => {
                  const levelsUrut = [...kompetensi.levels].sort((a, b) => a.level - b.level);

                  if (levelsUrut.length === 0) {
                    return (
                      <tr
                        key={kompetensi.id}
                        className="border-b border-slate-300 dark:border-slate-700 transition-colors"
                      >
                        <td className="border border-slate-300 dark:border-slate-700 bg-background dark:bg-card p-3 sm:p-4 text-foreground align-top">
                          <div className="flex flex-col gap-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-muted text-foreground border">
                                  {kompetensi.kode}
                                </span>
                                <h3 className="font-bold text-sm sm:text-base leading-tight">
                                  {kompetensi.nama}
                                </h3>
                              </div>
                              {isAdmin && <DialogEditKamus kompetensi={kompetensi} />}
                            </div>
                            <div>
                              <BadgeKategoriKompetensi kategori={kompetensi.kategori} />
                            </div>
                            {kompetensi.definisi && (
                              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                {kompetensi.definisi}
                              </p>
                            )}
                          </div>
                        </td>
                        <td
                          colSpan={4}
                          className="border border-slate-300 dark:border-slate-700 p-6 text-center text-muted-foreground italic"
                        >
                          Belum ada level & indikator tersimpan. {isAdmin && "Klik 'Ubah Kamus' untuk melengkapi."}
                        </td>
                      </tr>
                    );
                  }

                  // Hitung total baris yang dibutuhkan oleh kompetensi ini
                  const totalBarisKompetensi = levelsUrut.reduce((total, lvl) => {
                    return total + Math.max(lvl.indikator.length, 1);
                  }, 0);

                  let firstKompetensiRowRendered = false;

                  return levelsUrut.map((lvl) => {
                    const warnaKelas = WARNA_LEVEL[lvl.level] ?? "bg-background text-foreground";
                    const listIndikator = lvl.indikator.length > 0 ? lvl.indikator : ["-"];
                    const jumlahBarisLevel = listIndikator.length;

                    return listIndikator.map((rawIndikator, indIdx) => {
                      const isFirstRowOfKompetensi = !firstKompetensiRowRendered;
                      if (isFirstRowOfKompetensi) {
                        firstKompetensiRowRendered = true;
                      }

                      const isFirstRowOfLevel = indIdx === 0;
                      const { kode: kodeIndikator, teks: teksIndikator } = pisahKodeDanTeks(
                        rawIndikator,
                        lvl.level,
                        indIdx,
                      );

                      return (
                        <tr
                          key={`${kompetensi.id}-${lvl.level}-${indIdx}`}
                          className="border-b border-slate-300 dark:border-slate-700 transition-colors"
                        >
                          {/* Kolom A: KOMPETENSI (rowspan seluruh level dan indikator kompetensi) */}
                          {isFirstRowOfKompetensi && (
                            <td
                              rowSpan={totalBarisKompetensi}
                              style={{ verticalAlign: "top" }}
                              className="border border-slate-300 dark:border-slate-700 bg-background dark:bg-card px-3 py-2.5 text-foreground align-top"
                            >
                              <div className="flex flex-col gap-2.5">
                                <div className="flex flex-wrap items-center justify-between gap-1.5">
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-muted text-foreground border">
                                      {kompetensi.kode}
                                    </span>
                                    <h3 className="font-bold text-sm sm:text-base leading-tight">
                                      {kompetensi.nama}
                                    </h3>
                                  </div>
                                  {isAdmin && <DialogEditKamus kompetensi={kompetensi} />}
                                </div>
                                <div>
                                  <BadgeKategoriKompetensi kategori={kompetensi.kategori} />
                                </div>
                                {kompetensi.definisi && (
                                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                    {kompetensi.definisi}
                                  </p>
                                )}
                              </div>
                            </td>
                          )}

                          {/* Kolom B: LEVEL (rowspan sebanyak indikator di level ini) */}
                          {isFirstRowOfLevel && (
                            <td
                              rowSpan={jumlahBarisLevel}
                              style={{ verticalAlign: "top" }}
                              className={`border border-slate-300 dark:border-slate-700 px-2 py-2.5 text-center align-top font-bold text-[13px] ${warnaKelas}`}
                            >
                              {lvl.level}
                            </td>
                          )}

                          {/* Kolom C: DESKRIPSI LEVEL (rowspan sebanyak indikator di level ini) */}
                          {isFirstRowOfLevel && (
                            <td
                              rowSpan={jumlahBarisLevel}
                              style={{ verticalAlign: "top" }}
                              className={`border border-slate-300 dark:border-slate-700 px-3 py-2.5 text-left align-top leading-relaxed text-[12px] font-normal ${warnaKelas}`}
                            >
                              {lvl.deskripsi || lvl.namaLevel || "-"}
                            </td>
                          )}

                          {/* Kolom D: KODE INDIKATOR */}
                          <td
                            style={{ verticalAlign: "top" }}
                            className={`border border-slate-300 dark:border-slate-700 px-2 py-2.5 text-center align-top font-mono font-medium text-[12px] shrink-0 whitespace-nowrap ${warnaKelas}`}
                          >
                            {kodeIndikator}
                          </td>

                          {/* Kolom E: INDIKATOR */}
                          <td
                            style={{ verticalAlign: "top" }}
                            className={`border border-slate-300 dark:border-slate-700 px-3 py-2.5 text-left align-top leading-relaxed text-[12px] font-normal ${warnaKelas}`}
                          >
                            {teksIndikator}
                          </td>
                        </tr>
                      );
                    });
                  });
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
