"use client";

import { useMemo, useState } from "react";
import { BarChart3, Search, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { TableEmptyState } from "@/components/shared/table-empty-state";
import { Breadcrumb } from "@/components/shared/breadcrumb";
import { TabelRekap } from "@/features/hasil/components/tabel-rekap";
import { cn } from "@/lib/utils";
import type { HasilLiveScoreKegiatan } from "@/features/penilaian/queries";

interface Props {
  data: HasilLiveScoreKegiatan;
  adaBanyakKegiatan?: boolean;
}

export function LiveScoreKegiatanView({ data, adaBanyakKegiatan }: Props) {
  const [jabatanTerpilih, setJabatanTerpilih] = useState<string>("semua");
  const [cari, setCari] = useState<string>("");

  const totalPesertaSemua = useMemo(() => {
    return data.daftarRekap.reduce((acc, curr) => acc + curr.totalPeserta, 0);
  }, [data.daftarRekap]);

  const totalLengkapSemua = useMemo(() => {
    return data.daftarRekap.reduce((acc, curr) => acc + curr.totalLengkap, 0);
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
    }));
  }, [data.daftarRekap, jabatanTerpilih, cari]);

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
                      <span className="font-mono text-[10px] opacity-80">({item.rekap.length})</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <Users className="size-3.5" />
                <span>Target Jabatan: <strong className="text-foreground">{data.daftarRekap[0]?.jabatan.namaJabatan}</strong></span>
              </div>
            )}

            {/* Input Cari Peserta */}
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
              <Input
                placeholder="Cari nama peserta..."
                value={cari}
                onChange={(e) => setCari(e.target.value)}
                className="h-8 pl-8 text-xs bg-background"
              />
            </div>
          </div>

          {/* Daftar Kartu Target Jabatan */}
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
        </>
      )}
    </div>
  );
}

