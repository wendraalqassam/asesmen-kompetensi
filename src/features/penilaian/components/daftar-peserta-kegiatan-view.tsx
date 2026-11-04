"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ClipboardCheck, Clock, FileEdit, RotateCcw, Search } from "lucide-react";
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
import type { PesertaTugasKegiatan } from "@/features/penilaian/queries";

interface Props {
  kegiatan: { id: string; judul: string; tujuan?: string | null };
  daftarJabatan: { id: string; nama: string; status?: string }[];
  daftarMetode: { id: number; nama: string }[];
  peserta: PesertaTugasKegiatan[];
}

const VARIAN_STATUS = {
  belum: "outline",
  draft: "secondary",
  selesai: "default",
} as const;

const LABEL_STATUS = {
  belum: "Belum Dinilai",
  draft: "Draf",
  selesai: "Selesai",
} as const;

export function DaftarPesertaKegiatanView({ kegiatan, daftarJabatan, daftarMetode, peserta }: Props) {
  const [cari, setCari] = useState("");
  const [filterJabatan, setFilterJabatan] = useState<string>("semua");
  const [filterMetode, setFilterMetode] = useState<string>("semua");
  const [filterStatus, setFilterStatus] = useState<"semua" | "belum" | "draft" | "selesai">("semua");

  // Hitung jumlah untuk tiap status filter
  const hitungan = useMemo(() => {
    return {
      semua: peserta.length,
      belum: peserta.filter((p) => p.statusPengerjaan === "belum").length,
      draft: peserta.filter((p) => p.statusPengerjaan === "draft").length,
      selesai: peserta.filter((p) => p.statusPengerjaan === "selesai").length,
    };
  }, [peserta]);

  // Filter daftar peserta sesuai filter yang aktif
  const pesertaTerfilter = useMemo(() => {
    return peserta.filter((p) => {
      // 1. Filter cari nama/NIP
      if (cari.trim()) {
        const q = cari.toLowerCase();
        const namaCocok = p.namaPeserta.toLowerCase().includes(q);
        const nipCocok = p.nipPeserta.toLowerCase().includes(q);
        if (!namaCocok && !nipCocok) return false;
      }
      // 2. Filter Jabatan
      if (filterJabatan !== "semua" && p.jabatanId !== filterJabatan) {
        return false;
      }
      // 3. Filter Metode (apakah peserta memiliki metode simulasi yang dipilih)
      if (
        filterMetode !== "semua" &&
        !p.metodeList.some((m) => m.metodeId.toString() === filterMetode)
      ) {
        return false;
      }
      // 4. Filter Status
      if (filterStatus !== "semua" && p.statusPengerjaan !== filterStatus) {
        return false;
      }
      return true;
    });
  }, [peserta, cari, filterJabatan, filterMetode, filterStatus]);

  const adaFilterAktif =
    cari.trim() !== "" ||
    filterJabatan !== "semua" ||
    filterMetode !== "semua" ||
    filterStatus !== "semua";

  function resetFilter() {
    setCari("");
    setFilterJabatan("semua");
    setFilterMetode("semua");
    setFilterStatus("semua");
  }

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumb
        items={[
          { label: "Penilaian Saya", href: "/penilaian" },
          { label: kegiatan.judul },
        ]}
      />

      {/* Header Halaman */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{kegiatan.judul}</h1>
      </div>

      {/* Kartu Tabel Terpadu dengan Toolbar Header */}
      <Card className="py-0 gap-0">
        {/* Toolbar Filter Satu Baris Terpadu */}
        <div className="flex flex-col gap-3 p-4 sm:p-5 border-b">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            {/* Input Pencarian & Dropdown Filters */}
            <div className="flex flex-1 flex-wrap items-center gap-2.5">
              <div className="relative min-w-[200px] flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Cari nama peserta atau NIP..."
                  value={cari}
                  onChange={(e) => setCari(e.target.value)}
                  className="h-9 pl-9 text-xs"
                />
              </div>

              {/* Target Jabatan */}
              <Select value={filterJabatan} onValueChange={setFilterJabatan}>
                <SelectTrigger className="h-9 w-[190px] text-xs">
                  <SelectValue placeholder="Target Jabatan" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="semua" className="text-xs">
                    Semua Target Jabatan
                  </SelectItem>
                  {daftarJabatan.map((j) => (
                    <SelectItem key={j.id} value={j.id} className="text-xs">
                      {j.nama}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Metode Simulasi */}
              <Select value={filterMetode} onValueChange={setFilterMetode}>
                <SelectTrigger className="h-9 w-[180px] text-xs">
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

            {/* Pill Status & Progres di sisi kanan */}
            <div className="flex flex-wrap items-center gap-1.5 shrink-0 pt-1 lg:pt-0">
              {(
                [
                  { id: "semua", label: "Semua", count: hitungan.semua },
                  { id: "belum", label: "Belum Dinilai", count: hitungan.belum },
                  { id: "draft", label: "Draf", count: hitungan.draft },
                  { id: "selesai", label: "Selesai", count: hitungan.selesai },
                ] as const
              ).map((st) => {
                const aktif = filterStatus === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setFilterStatus(st.id)}
                    className={cn(
                      "flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors border",
                      aktif
                        ? "bg-primary border-primary text-primary-foreground shadow-sm"
                        : "border-border/80 bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    <span>{st.label}</span>
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.2 text-[10px]",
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
        </div>

        {/* Tabel Peserta */}
        <CardContent className="p-0">
          {pesertaTerfilter.length === 0 ? (
            <TableEmptyState icon={ClipboardCheck}>
              {peserta.length === 0
                ? "Belum ada penugasan peserta untuk Anda pada kegiatan ini."
                : "Tidak ada peserta yang cocok dengan filter pencarian saat ini."}
            </TableEmptyState>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12 text-center pl-6">No.</TableHead>
                  <TableHead>Peserta</TableHead>
                  <TableHead>Target Jabatan</TableHead>
                  <TableHead>Metode Simulasi</TableHead>
                  <TableHead>Status & Progres</TableHead>
                  <TableHead className="text-right pr-6">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pesertaTerfilter.map((item, index) => {
                  return (
                    <TableRow key={item.kegiatanPesertaId} className="hover:bg-muted/50 transition-colors">
                      <TableCell className="text-center font-mono text-xs text-muted-foreground pl-6">
                        {index + 1}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium text-foreground">{item.namaPeserta}</span>
                          <span className="font-mono text-xs text-muted-foreground">{item.nipPeserta}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1 items-start">
                          <span className="text-sm font-medium">{item.namaJabatan}</span>
                          <BadgeStatusKegiatan status={item.statusJabatan} />
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1.5">
                          {item.metodeList.map((m) => (
                            <Badge key={m.metodeId} variant="outline" className="text-xs font-normal">
                              {m.namaMetode}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Badge variant={VARIAN_STATUS[item.statusPengerjaan]} className="gap-1 text-xs">
                            {item.statusPengerjaan === "selesai" && <CheckCircle2 className="size-3" />}
                            {item.statusPengerjaan === "draft" && <FileEdit className="size-3" />}
                            {item.statusPengerjaan === "belum" && <Clock className="size-3" />}
                            {LABEL_STATUS[item.statusPengerjaan]}
                          </Badge>
                          <span className="font-mono text-xs text-muted-foreground">
                            ({item.metodeSelesai}/{item.totalMetode} metode)
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        {(() => {
                          const bisaEdit = item.statusJabatan === "berlangsung";
                          return (
                            <Button
                              asChild
                              size="sm"
                              variant={item.statusPengerjaan === "selesai" || !bisaEdit ? "outline" : "default"}
                            >
                              <Link
                                href={`/penilaian/peserta/${item.kegiatanPesertaId}`}
                                className="inline-flex items-center gap-1.5"
                              >
                                {bisaEdit ? (
                                  <>
                                    {item.statusPengerjaan === "belum" && "Mulai Nilai"}
                                    {item.statusPengerjaan === "draft" && "Lanjutkan"}
                                    {item.statusPengerjaan === "selesai" && "Lihat / Revisi"}
                                  </>
                                ) : (
                                  "Lihat Nilai"
                                )}
                                <ArrowRight className="size-3.5" />
                              </Link>
                            </Button>
                          );
                        })()}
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
