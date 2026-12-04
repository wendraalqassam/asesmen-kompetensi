"use client";

import { Fragment, useMemo, useState } from "react";
import {
  BarChart3,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Search,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TableEmptyState } from "@/components/shared/table-empty-state";
import { Breadcrumb } from "@/components/shared/breadcrumb";
import { BadgeRekomendasi } from "@/features/hasil/components/badge-rekomendasi";
import { GrafikKompetensiChart } from "@/features/hasil/components/grafik-kompetensi-chart";
import { TabelRekap } from "@/features/hasil/components/tabel-rekap";
import { cn } from "@/lib/utils";
import type { HasilLiveScoreKegiatan } from "@/features/penilaian/queries";

interface Props {
  data: HasilLiveScoreKegiatan;
  adaBanyakKegiatan?: boolean;
}

type TabLiveScore = "rekap" | "grafik";

export function LiveScoreKegiatanView({ data, adaBanyakKegiatan }: Props) {
  const [tabAktif, setTabAktif] = useState<TabLiveScore>("rekap");
  const [jabatanTerpilih, setJabatanTerpilih] = useState<string>("semua");
  const [cari, setCari] = useState<string>("");
  // Default semua row peserta tertutup (collapse) — klik baris untuk membuka/menutup grafik
  const [terbukaIds, setTerbukaIds] = useState<Set<string>>(() => new Set());

  const totalPesertaSemua = useMemo(() => {
    return data.daftarRekap.reduce((acc, curr) => acc + curr.totalPeserta, 0);
  }, [data.daftarRekap]);

  const totalLengkapSemua = useMemo(() => {
    return data.daftarRekap.reduce((acc, curr) => acc + curr.totalLengkap, 0);
  }, [data.daftarRekap]);

  const totalGrafikPeserta = useMemo(() => {
    return data.daftarRekap.reduce((acc, curr) => acc + curr.grafikPeserta.length, 0);
  }, [data.daftarRekap]);

  const daftarRekapTerfilter = useMemo(() => {
    let list = data.daftarRekap;
    if (jabatanTerpilih !== "semua") {
      list = list.filter((item) => item.jabatan.id === jabatanTerpilih);
    }

    if (!cari.trim()) return list;

    const query = cari.toLowerCase();
    return list.map((item) => ({
      ...item,
      rekap: item.rekap.filter((r) => r.nama.toLowerCase().includes(query)),
      grafikPeserta: item.grafikPeserta.filter(
        (p) => p.nama.toLowerCase().includes(query) || p.nip.toLowerCase().includes(query),
      ),
    }));
  }, [data.daftarRekap, jabatanTerpilih, cari]);

  const semuaIdGrafikTampil = useMemo(() => {
    return daftarRekapTerfilter.flatMap((item) => item.grafikPeserta.map((p) => p.kegiatanPesertaId));
  }, [daftarRekapTerfilter]);

  const adaYangTerbuka = semuaIdGrafikTampil.some((id) => terbukaIds.has(id));

  function toggleRow(id: string) {
    setTerbukaIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSemuaRow() {
    if (adaYangTerbuka) {
      setTerbukaIds(new Set());
    } else {
      setTerbukaIds(new Set(semuaIdGrafikTampil));
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {adaBanyakKegiatan && (
        <Breadcrumb
          items={[
            { label: "Rekap Live Score", href: "/penilaian/livescore" },
            { label: data.kegiatan.judul },
          ]}
        />
      )}

      {/* Header Kegiatan */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-primary text-xs font-semibold uppercase tracking-wider mb-1">
            <BarChart3 className="size-4" />
            <span>Rekap Live Score</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">{data.kegiatan.judul}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Badge variant="outline" className="text-xs">
            {data.daftarRekap.length} Target Jabatan
          </Badge>
          <Badge variant="secondary" className="text-xs">
            {totalLengkapSemua}/{totalPesertaSemua} Selesai
          </Badge>
        </div>
      </div>

      {data.daftarRekap.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <TableEmptyState icon={BarChart3}>
              Belum ada Target Jabatan aktif yang ditugaskan kepada Anda pada kegiatan ini.
            </TableEmptyState>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Tab Navigasi: Rekap Live Score & Grafik Kompetensi */}
          <nav className="flex gap-1 overflow-x-auto border-b">
            <button
              type="button"
              onClick={() => setTabAktif("rekap")}
              className={cn(
                "shrink-0 cursor-pointer border-b-2 px-3 py-2 text-sm transition-colors",
                tabAktif === "rekap"
                  ? "border-primary font-medium text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              Rekap Hasil
            </button>
            <button
              type="button"
              onClick={() => setTabAktif("grafik")}
              className={cn(
                "inline-flex shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-3 py-2 text-sm transition-colors",
                tabAktif === "grafik"
                  ? "border-primary font-medium text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              <span>Grafik Kompetensi</span>
              <span className="rounded-full bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                {totalGrafikPeserta}
              </span>
            </button>
          </nav>

          {/* Toolbar: Filter Target Jabatan & Pencarian Peserta */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-3 bg-muted/40 rounded-xl border">
            {/* Filter Target Jabatan */}
            {data.daftarRekap.length > 1 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setJabatanTerpilih("semua")}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer",
                    jabatanTerpilih === "semua"
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "bg-background text-muted-foreground hover:bg-muted hover:text-foreground border border-border/60",
                  )}
                >
                  <span>Semua Jabatan</span>
                  <span className="font-mono text-[10px] opacity-80">({data.daftarRekap.length})</span>
                </button>

                {data.daftarRekap.map((item) => {
                  const aktif = jabatanTerpilih === item.jabatan.id;
                  const jumlahTab = tabAktif === "grafik" ? item.grafikPeserta.length : item.rekap.length;
                  return (
                    <button
                      key={item.jabatan.id}
                      type="button"
                      onClick={() => setJabatanTerpilih(item.jabatan.id)}
                      className={cn(
                        "flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer",
                        aktif
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "bg-background text-muted-foreground hover:bg-muted hover:text-foreground border border-border/60",
                      )}
                    >
                      <span className="truncate max-w-[200px]">{item.jabatan.namaJabatan}</span>
                      <span className="font-mono text-[10px] opacity-80">({jumlahTab})</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <Users className="size-3.5" />
                <span>
                  Target Jabatan: <strong className="text-foreground">{data.daftarRekap[0]?.jabatan.namaJabatan}</strong>
                </span>
              </div>
            )}

            {/* Input Cari Peserta + tombol Buka/Tutup Semua pada tab Grafik */}
            <div className="flex flex-wrap items-center gap-2">
              {tabAktif === "grafik" && semuaIdGrafikTampil.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={toggleSemuaRow}
                  className="h-8 gap-1.5 bg-background text-xs"
                >
                  {adaYangTerbuka ? (
                    <>
                      <ChevronsDownUp className="size-3.5" /> Tutup Semua
                    </>
                  ) : (
                    <>
                      <ChevronsUpDown className="size-3.5" /> Buka Semua
                    </>
                  )}
                </Button>
              )}

              <div className="relative w-full sm:w-64">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                <Input
                  placeholder={tabAktif === "grafik" ? "Cari nama atau NIP peserta..." : "Cari nama peserta..."}
                  value={cari}
                  onChange={(e) => setCari(e.target.value)}
                  className="h-8 pl-8 text-xs bg-background"
                />
              </div>
            </div>
          </div>

          {/* Konten Tab Aktif */}
          {tabAktif === "rekap" ? (
            <div className="flex flex-col gap-6">
              {daftarRekapTerfilter.map(({ jabatan, rekap }) => (
                <Card key={jabatan.id}>
                  <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4">
                    <div>
                      <CardTitle className="text-lg font-bold">{jabatan.namaJabatan}</CardTitle>
                      <CardDescription className="text-xs mt-0.5">
                        {rekap.length} peserta ({rekap.filter((r) => r.lengkap).length} selesai)
                      </CardDescription>
                    </div>
                    <Badge variant={jabatan.status === "final" ? "default" : "outline"} className="w-fit text-xs">
                      {jabatan.status === "final" ? "Hasil Final (snapshot)" : "Hasil Sementara (live)"}
                    </Badge>
                  </CardHeader>
                  <CardContent className="overflow-x-auto p-0">
                    {rekap.length === 0 ? (
                      <TableEmptyState icon={BarChart3}>
                        {cari
                          ? "Tidak ada peserta yang cocok dengan kata kunci pencarian."
                          : "Belum ada peserta pada Target Jabatan ini."}
                      </TableEmptyState>
                    ) : (
                      <TabelRekap rekap={rekap} />
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              {daftarRekapTerfilter.map(({ jabatan, grafikPeserta }) => (
                <Card key={jabatan.id}>
                  <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4">
                    <div>
                      <CardTitle className="text-lg font-bold">{jabatan.namaJabatan}</CardTitle>
                      <CardDescription className="text-xs mt-0.5">
                        {grafikPeserta.length} peserta ({grafikPeserta.filter((p) => p.lengkap).length} selesai)
                        {" • "}Klik baris peserta untuk melihat grafik kompetensi
                      </CardDescription>
                    </div>
                    <Badge variant={jabatan.status === "final" ? "default" : "outline"} className="w-fit text-xs">
                      {jabatan.status === "final" ? "Hasil Final (snapshot)" : "Hasil Sementara (live)"}
                    </Badge>
                  </CardHeader>
                  <CardContent className="overflow-x-auto p-0">
                    {grafikPeserta.length === 0 ? (
                      <TableEmptyState icon={BarChart3}>
                        {cari
                          ? "Tidak ada peserta yang cocok dengan kata kunci pencarian."
                          : "Belum ada peserta pada Target Jabatan ini."}
                      </TableEmptyState>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="w-10 pl-4" />
                            <TableHead className="w-12 text-center">No.</TableHead>
                            <TableHead className="min-w-48">Peserta</TableHead>
                            <TableHead>Total Skor</TableHead>
                            <TableHead>JPM</TableHead>
                            <TableHead>Rekomendasi</TableHead>
                            <TableHead className="pr-6">Kelengkapan</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {grafikPeserta.map((p, idx) => {
                            const terbuka = terbukaIds.has(p.kegiatanPesertaId);
                            return (
                              <Fragment key={p.kegiatanPesertaId}>
                                <TableRow
                                  role="button"
                                  tabIndex={0}
                                  aria-expanded={terbuka}
                                  onClick={() => toggleRow(p.kegiatanPesertaId)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter" || e.key === " ") {
                                      e.preventDefault();
                                      toggleRow(p.kegiatanPesertaId);
                                    }
                                  }}
                                  className={cn(
                                    "cursor-pointer select-none transition-colors hover:bg-muted/60",
                                    terbuka && "bg-muted/40",
                                  )}
                                >
                                  <TableCell className="pl-4 text-muted-foreground">
                                    {terbuka ? (
                                      <ChevronDown className="size-4 text-primary" />
                                    ) : (
                                      <ChevronRight className="size-4" />
                                    )}
                                  </TableCell>
                                  <TableCell className="text-center font-mono text-xs text-muted-foreground">
                                    {p.noUrut ?? idx + 1}
                                  </TableCell>
                                  <TableCell>
                                    <div className="flex flex-col">
                                      <span className="font-medium text-foreground">{p.nama}</span>
                                      <span className="font-mono text-[11px] text-muted-foreground">
                                        {p.nip}
                                        {p.jabatanSaatIni ? ` • ${p.jabatanSaatIni}` : ""}
                                      </span>
                                    </div>
                                  </TableCell>
                                  <TableCell className="font-mono text-xs font-medium text-foreground">
                                    {p.totalSkor !== null ? `${p.totalSkor.toFixed(2)} / ${p.totalStandar}` : "-"}
                                  </TableCell>
                                  <TableCell className="font-mono text-xs font-semibold">
                                    {p.jpm !== null ? `${(p.jpm * 100).toFixed(2)}%` : "-"}
                                  </TableCell>
                                  <TableCell>
                                    <BadgeRekomendasi rekomendasi={p.lengkap ? p.rekomendasi : null} />
                                  </TableCell>
                                  <TableCell className="pr-6">
                                    {p.lengkap ? (
                                      <Badge variant="secondary">Lengkap</Badge>
                                    ) : (
                                      <Badge variant="outline">
                                        {p.perKompetensi.some((k) => k.capaian > 0) ? "Sebagian" : "Belum dinilai"}
                                      </Badge>
                                    )}
                                  </TableCell>
                                </TableRow>

                                {terbuka && (
                                  <TableRow className="bg-muted/20 hover:bg-muted/20">
                                    <TableCell colSpan={7} className="px-4 py-4 sm:px-6">
                                      <GrafikKompetensiChart
                                        namaPeserta={p.nama}
                                        data={p.perKompetensi}
                                        jpm={p.jpm}
                                        lengkap={p.lengkap}
                                      />
                                    </TableCell>
                                  </TableRow>
                                )}
                              </Fragment>
                            );
                          })}
                        </TableBody>
                      </Table>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
