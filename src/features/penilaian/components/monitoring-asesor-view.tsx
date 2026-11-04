"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileEdit,
  RotateCcw,
  Search,
  UserCheck,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TableEmptyState } from "@/components/shared/table-empty-state";
import { Breadcrumb } from "@/components/shared/breadcrumb";
import { BadgeStatusKegiatan } from "@/features/kegiatan/components/badge-status-kegiatan";
import { cn } from "@/lib/utils";
import type { HasilMonitoringAsesorKegiatan } from "@/features/penilaian/queries";

interface Props {
  data: HasilMonitoringAsesorKegiatan;
  adaBanyakKegiatan?: boolean;
}

const LABEL_STATUS = {
  belum: "Belum Dinilai",
  draft: "Draf",
  selesai: "Sudah Dinilai",
} as const;

function formatWaktuSingkat(iso: string | null): string | null {
  if (!iso) return null;
  try {
    const d = new Date(iso);
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(d);
  } catch {
    return null;
  }
}

function inisialNama(nama: string): string {
  return nama
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((k) => k[0]?.toUpperCase() ?? "")
    .join("");
}

export function MonitoringAsesorView({ data, adaBanyakKegiatan = false }: Props) {
  const { kegiatan, daftarJabatan, daftarMetode, daftarAsesor, barisPenugasan } = data;

  const [cari, setCari] = useState("");
  const [filterJabatan, setFilterJabatan] = useState<string>("semua");
  const [filterAsesor, setFilterAsesor] = useState<string>("semua");
  const [filterMetode, setFilterMetode] = useState<string>("semua");
  const [filterStatus, setFilterStatus] = useState<"semua" | "belum" | "draft" | "selesai">("semua");

  // Ringkasan angka keseluruhan (atau terfilter jabatan jika dipilih)
  const ringkasan = useMemo(() => {
    const sumber =
      filterJabatan === "semua"
        ? barisPenugasan
        : barisPenugasan.filter((b) => b.jabatanId === filterJabatan);

    const total = sumber.length;
    const selesai = sumber.filter((b) => b.statusPengerjaan === "selesai").length;
    const draft = sumber.filter((b) => b.statusPengerjaan === "draft").length;
    const belum = sumber.filter((b) => b.statusPengerjaan === "belum").length;
    const persenSelesai = total > 0 ? Math.round((selesai / total) * 100) : 0;

    return { total, selesai, draft, belum, persenSelesai };
  }, [barisPenugasan, filterJabatan]);

  // Rekap per asesor yang responsif terhadap filterJabatan & filterMetode
  const rekapAsesorTerfilter = useMemo(() => {
    if (filterJabatan === "semua" && filterMetode === "semua") {
      return daftarAsesor;
    }
    const map = new Map<
      string,
      { id: string; nama: string; email: string; totalTugas: number; selesai: number; draft: number; belum: number }
    >();
    for (const b of barisPenugasan) {
      if (filterJabatan !== "semua" && b.jabatanId !== filterJabatan) continue;
      if (filterMetode !== "semua" && b.metodeId.toString() !== filterMetode) continue;

      let item = map.get(b.asesorId);
      if (!item) {
        item = {
          id: b.asesorId,
          nama: b.namaAsesor,
          email: b.emailAsesor,
          totalTugas: 0,
          selesai: 0,
          draft: 0,
          belum: 0,
        };
        map.set(b.asesorId, item);
      }
      item.totalTugas += 1;
      if (b.statusPengerjaan === "selesai") item.selesai += 1;
      else if (b.statusPengerjaan === "draft") item.draft += 1;
      else item.belum += 1;
    }
    return [...map.values()].sort((a, b) => a.nama.localeCompare(b.nama, "id"));
  }, [daftarAsesor, barisPenugasan, filterJabatan, filterMetode]);

  // Hitungan untuk pill status (sebelum difilter oleh filterStatus itu sendiri)
  const hitunganStatus = useMemo(() => {
    const praStatus = barisPenugasan.filter((b) => {
      if (cari.trim()) {
        const q = cari.toLowerCase();
        const cocok =
          b.namaPeserta.toLowerCase().includes(q) ||
          b.nipPeserta.toLowerCase().includes(q) ||
          b.namaAsesor.toLowerCase().includes(q);
        if (!cocok) return false;
      }
      if (filterJabatan !== "semua" && b.jabatanId !== filterJabatan) return false;
      if (filterAsesor !== "semua" && b.asesorId !== filterAsesor) return false;
      if (filterMetode !== "semua" && b.metodeId.toString() !== filterMetode) return false;
      return true;
    });

    return {
      semua: praStatus.length,
      belum: praStatus.filter((b) => b.statusPengerjaan === "belum").length,
      draft: praStatus.filter((b) => b.statusPengerjaan === "draft").length,
      selesai: praStatus.filter((b) => b.statusPengerjaan === "selesai").length,
    };
  }, [barisPenugasan, cari, filterJabatan, filterAsesor, filterMetode]);

  // Baris penugasan yang ditampilkan di tabel
  const barisTerfilter = useMemo(() => {
    return barisPenugasan.filter((b) => {
      if (cari.trim()) {
        const q = cari.toLowerCase();
        const cocok =
          b.namaPeserta.toLowerCase().includes(q) ||
          b.nipPeserta.toLowerCase().includes(q) ||
          b.namaAsesor.toLowerCase().includes(q);
        if (!cocok) return false;
      }
      if (filterJabatan !== "semua" && b.jabatanId !== filterJabatan) return false;
      if (filterAsesor !== "semua" && b.asesorId !== filterAsesor) return false;
      if (filterMetode !== "semua" && b.metodeId.toString() !== filterMetode) return false;
      if (filterStatus !== "semua" && b.statusPengerjaan !== filterStatus) return false;
      return true;
    });
  }, [barisPenugasan, cari, filterJabatan, filterAsesor, filterMetode, filterStatus]);

  const adaFilterAktif =
    cari.trim() !== "" ||
    filterJabatan !== "semua" ||
    filterAsesor !== "semua" ||
    filterMetode !== "semua" ||
    filterStatus !== "semua";

  function resetFilter() {
    setCari("");
    setFilterJabatan("semua");
    setFilterAsesor("semua");
    setFilterMetode("semua");
    setFilterStatus("semua");
  }

  return (
    <div className="flex flex-col gap-5">
      {adaBanyakKegiatan && (
        <Breadcrumb
          items={[
            { label: "Monitoring Input Asesor", href: "/penilaian/monitoring" },
            { label: kegiatan.judul },
          ]}
        />
      )}

      {/* Header Halaman */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary mb-1">
            <ClipboardCheck className="size-3.5" />
            <span>Monitoring Input Asesor</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">{kegiatan.judul}</h1>
          {kegiatan.tujuan && <p className="text-xs text-muted-foreground mt-0.5">{kegiatan.tujuan}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Badge variant="outline" className="text-xs font-normal">
            {daftarJabatan.length} Target Jabatan
          </Badge>
          <Badge variant="outline" className="text-xs font-normal">
            {daftarAsesor.length} Asesor Terlibat
          </Badge>
          <Badge variant="secondary" className="text-xs font-medium">
            {ringkasan.selesai}/{ringkasan.total} Selesai ({ringkasan.persenSelesai}%)
          </Badge>
        </div>
      </div>

      {/* 4 Kartu Ringkasan Statistik — Proporsional & Rapi */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card size="sm" className="py-3.5">
          <CardContent className="flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-xs font-medium text-muted-foreground">Total Penugasan</p>
              <div className="text-2xl font-bold tabular-nums leading-tight">{ringkasan.total}</div>
              <p className="text-[11px] text-muted-foreground">Peserta × metode simulasi</p>
            </div>
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Users className="size-5" />
            </div>
          </CardContent>
        </Card>

        <Card size="sm" className="py-3.5">
          <CardContent className="flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">Sudah Dinilai (Selesai)</p>
              <div className="text-2xl font-bold tabular-nums leading-tight text-emerald-700 dark:text-emerald-400">
                {ringkasan.selesai}{" "}
                <span className="text-sm font-medium text-emerald-600/80 dark:text-emerald-400/80">
                  ({ringkasan.persenSelesai}%)
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">Seluruh kompetensi di-submit</p>
            </div>
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="size-5" />
            </div>
          </CardContent>
        </Card>

        <Card size="sm" className="py-3.5">
          <CardContent className="flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-xs font-medium text-amber-700 dark:text-amber-400">Sedang Dikerjakan (Draf)</p>
              <div className="text-2xl font-bold tabular-nums leading-tight text-amber-700 dark:text-amber-400">
                {ringkasan.draft}
              </div>
              <p className="text-[11px] text-muted-foreground">Tersimpan sementara (draf)</p>
            </div>
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <FileEdit className="size-5" />
            </div>
          </CardContent>
        </Card>

        <Card size="sm" className="py-3.5">
          <CardContent className="flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-xs font-medium text-destructive">Belum Dinilai</p>
              <div className="text-2xl font-bold tabular-nums leading-tight text-destructive">
                {ringkasan.belum}
              </div>
              <p className="text-[11px] text-muted-foreground">Belum ada nilai masuk</p>
            </div>
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
              <AlertCircle className="size-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Ringkasan Progres per Asesor */}
      {rekapAsesorTerfilter.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <UserCheck className="size-4 text-primary" />
              <h2 className="text-sm font-semibold text-foreground">Rekap Progres per Asesor</h2>
              <span className="text-xs text-muted-foreground">
                — klik kartu untuk memfilter penugasan asesor
              </span>
            </div>
            {filterAsesor !== "semua" && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setFilterAsesor("semua")}
                className="h-7 px-2.5 text-xs"
              >
                <RotateCcw className="size-3 mr-1" />
                Tampilkan Semua Asesor
              </Button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {rekapAsesorTerfilter.map((asesor) => {
              const persen = asesor.totalTugas > 0 ? Math.round((asesor.selesai / asesor.totalTugas) * 100) : 0;
              const terpilih = filterAsesor === asesor.id;

              return (
                <button
                  key={asesor.id}
                  type="button"
                  onClick={() => setFilterAsesor(terpilih ? "semua" : asesor.id)}
                  className={cn(
                    "group flex flex-col gap-3 rounded-xl bg-card px-5 py-4 text-left shadow-xs ring-1 transition-all cursor-pointer",
                    terpilih
                      ? "ring-2 ring-primary bg-primary/[0.04]"
                      : "ring-foreground/10 hover:ring-primary/50 hover:bg-muted/30",
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={cn(
                          "flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors",
                          terpilih
                            ? "bg-primary text-primary-foreground"
                            : "bg-primary/10 text-primary",
                        )}
                      >
                        {inisialNama(asesor.nama)}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-sm truncate text-foreground">{asesor.nama}</p>
                        <p className="text-xs text-muted-foreground truncate">{asesor.email}</p>
                      </div>
                    </div>
                    <Badge
                      variant={persen === 100 ? "default" : "secondary"}
                      className={cn(
                        "shrink-0 tabular-nums text-xs font-semibold",
                        persen === 100 && "bg-emerald-600 hover:bg-emerald-600 text-white",
                      )}
                    >
                      {asesor.selesai}/{asesor.totalTugas} ({persen}%)
                    </Badge>
                  </div>

                  {/* Progress bar dengan track yang kontras di semua tema */}
                  <div className="h-2 w-full overflow-hidden rounded-full bg-foreground/10">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-300",
                        persen === 100 ? "bg-emerald-500" : persen > 0 ? "bg-primary" : "bg-transparent",
                      )}
                      style={{ width: `${persen}%` }}
                    />
                  </div>

                  {/* Rincian angka */}
                  <div className="flex items-center justify-between text-xs pt-0.5">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                        <span className="size-1.5 rounded-full bg-emerald-500" />
                        Selesai: {asesor.selesai}
                      </span>
                      <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium">
                        <span className="size-1.5 rounded-full bg-amber-500" />
                        Draf: {asesor.draft}
                      </span>
                      <span className="inline-flex items-center gap-1 text-destructive font-medium">
                        <span className="size-1.5 rounded-full bg-destructive" />
                        Belum: {asesor.belum}
                      </span>
                    </div>
                    {terpilih && (
                      <span className="text-[11px] font-medium text-primary">Difilter</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Kartu Tabel Detail Penugasan Peserta & Metode (py-0 gap-0 agar toolbar rapat di atas) */}
      <Card className="py-0 gap-0">
        {/* Baris 1: Judul Tabel & Pill Status */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-4 border-b">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Daftar Penugasan Peserta & Metode Simulasi</h2>
            <p className="text-xs text-muted-foreground">
              Menampilkan {barisTerfilter.length} dari {barisPenugasan.length} penugasan
            </p>
          </div>

          {/* Pill Status Filter */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "semua", label: "Semua", count: hitunganStatus.semua },
                { id: "belum", label: "Belum Dinilai", count: hitunganStatus.belum },
                { id: "draft", label: "Draf", count: hitunganStatus.draft },
                { id: "selesai", label: "Selesai", count: hitunganStatus.selesai },
              ] as const
            ).map((st) => {
              const aktif = filterStatus === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setFilterStatus(st.id)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors border cursor-pointer",
                    aktif
                      ? "bg-primary border-primary text-primary-foreground shadow-xs"
                      : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <span>{st.label}</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.2 text-[10px] tabular-nums",
                      aktif
                        ? "bg-primary-foreground/20 text-primary-foreground"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {st.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Baris 2: Pencarian & Dropdown Filter */}
        <div className="flex flex-col md:flex-row md:items-center gap-2.5 px-5 py-3 bg-muted/25 border-b">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Cari nama peserta, NIP, atau nama asesor..."
              value={cari}
              onChange={(e) => setCari(e.target.value)}
              className="h-9 pl-9 text-xs bg-background"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Filter Target Jabatan */}
            <Select value={filterJabatan} onValueChange={setFilterJabatan}>
              <SelectTrigger className="h-9 w-[190px] text-xs bg-background">
                <SelectValue placeholder="Target Jabatan" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="semua" className="text-xs">
                  Semua Target Jabatan
                </SelectItem>
                {daftarJabatan.map((j) => (
                  <SelectItem key={j.id} value={j.id} className="text-xs">
                    {j.namaJabatan}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Filter Asesor */}
            <Select value={filterAsesor} onValueChange={setFilterAsesor}>
              <SelectTrigger className="h-9 w-[180px] text-xs bg-background">
                <SelectValue placeholder="Semua Asesor" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="semua" className="text-xs">
                  Semua Asesor ({daftarAsesor.length})
                </SelectItem>
                {daftarAsesor.map((a) => (
                  <SelectItem key={a.id} value={a.id} className="text-xs">
                    {a.nama}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Filter Metode Simulasi */}
            <Select value={filterMetode} onValueChange={setFilterMetode}>
              <SelectTrigger className="h-9 w-[185px] text-xs bg-background">
                <SelectValue placeholder="Metode Simulasi" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="semua" className="text-xs">
                  Semua Metode Simulasi
                </SelectItem>
                {daftarMetode.map((m) => (
                  <SelectItem key={m.id} value={m.id.toString()} className="text-xs">
                    {m.nama}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {adaFilterAktif && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetFilter}
                className="h-9 px-2.5 text-xs text-muted-foreground hover:text-foreground shrink-0"
              >
                <RotateCcw className="size-3.5 mr-1" />
                Reset
              </Button>
            )}
          </div>
        </div>

        {/* Tabel Data */}
        <CardContent className="p-0">
          {barisTerfilter.length === 0 ? (
            <TableEmptyState icon={ClipboardCheck}>
              {barisPenugasan.length === 0
                ? "Belum ada plotting penugasan asesor pada kegiatan ini. Silakan atur penugasan asesor di menu Kegiatan terlebih dahulu."
                : "Tidak ada data penugasan peserta & asesor yang cocok dengan filter saat ini."}
            </TableEmptyState>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="w-12 text-center pl-6">No.</TableHead>
                  <TableHead>Peserta</TableHead>
                  <TableHead>Target Jabatan</TableHead>
                  <TableHead>Metode Simulasi</TableHead>
                  <TableHead>Asesor Penilai</TableHead>
                  <TableHead>Progres Kompetensi</TableHead>
                  <TableHead>Status Input</TableHead>
                  <TableHead className="text-right pr-6">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {barisTerfilter.map((row, idx) => {
                  const persenKomp =
                    row.totalKompetensi > 0
                      ? Math.round((row.terisi / row.totalKompetensi) * 100)
                      : 0;
                  const waktuFormatted = formatWaktuSingkat(row.waktuTerakhir);

                  return (
                    <TableRow key={row.penugasanId} className="hover:bg-muted/40 transition-colors">
                      <TableCell className="text-center font-mono text-xs text-muted-foreground pl-6">
                        {idx + 1}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium text-foreground">{row.namaPeserta}</span>
                          <span className="font-mono text-xs text-muted-foreground">{row.nipPeserta}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1 items-start">
                          <span className="text-xs font-medium">{row.namaJabatan}</span>
                          <BadgeStatusKegiatan status={row.statusJabatan} />
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs font-medium">
                          {row.namaMetode}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="text-xs font-semibold text-foreground">{row.namaAsesor}</span>
                          <span className="text-[11px] text-muted-foreground">{row.emailAsesor}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1.5 min-w-[140px]">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-mono font-medium">
                              {row.terisi}/{row.totalKompetensi} kompetensi
                            </span>
                            <span className="font-mono text-[11px] text-muted-foreground">
                              {persenKomp}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-foreground/10">
                            <div
                              className={cn(
                                "h-full rounded-full transition-all",
                                row.statusPengerjaan === "selesai"
                                  ? "bg-emerald-500"
                                  : row.statusPengerjaan === "draft"
                                    ? "bg-amber-500"
                                    : "bg-transparent",
                              )}
                              style={{ width: `${persenKomp}%` }}
                            />
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col items-start gap-1">
                          {row.statusPengerjaan === "selesai" && (
                            <Badge className="gap-1 bg-emerald-600 hover:bg-emerald-600 text-white text-xs">
                              <CheckCircle2 className="size-3" />
                              {LABEL_STATUS.selesai}
                            </Badge>
                          )}
                          {row.statusPengerjaan === "draft" && (
                            <Badge
                              variant="secondary"
                              className="gap-1 border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs"
                            >
                              <FileEdit className="size-3" />
                              {LABEL_STATUS.draft}
                            </Badge>
                          )}
                          {row.statusPengerjaan === "belum" && (
                            <Badge
                              variant="outline"
                              className="gap-1 border-destructive/40 bg-destructive/10 text-destructive text-xs"
                            >
                              <Clock className="size-3" />
                              {LABEL_STATUS.belum}
                            </Badge>
                          )}
                          {waktuFormatted && (
                            <span className="text-[10px] text-muted-foreground">
                              Update: {waktuFormatted}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <Button asChild size="sm" variant="outline" className="h-8 text-xs">
                          <Link
                            href={`/penilaian/peserta/${row.kegiatanPesertaId}?metode=${row.metodeId}`}
                            className="inline-flex items-center gap-1.5"
                          >
                            Lihat Lembar
                            <ArrowRight className="size-3.5" />
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
