"use client";

import { useMemo, useState } from "react";
import { BarChart3, LayoutGrid, List, Search, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { TableEmptyState } from "@/components/shared/table-empty-state";
import { BadgeRekomendasi } from "@/features/hasil/components/badge-rekomendasi";
import { GrafikKompetensiChart } from "@/features/hasil/components/grafik-kompetensi-chart";
import { cn } from "@/lib/utils";
import type { PesertaGrafikKompetensi } from "@/features/hasil/queries";

interface Props {
  pesertaList: PesertaGrafikKompetensi[];
}

export function GrafikKompetensiView({ pesertaList }: Props) {
  const [cari, setCari] = useState("");
  const [mode, setMode] = useState<"per-peserta" | "semua">("per-peserta");
  const [terpilihId, setTerpilihId] = useState<string>(pesertaList[0]?.kegiatanPesertaId ?? "");

  const pesertaTerfilter = useMemo(() => {
    const q = cari.trim().toLowerCase();
    if (!q) return pesertaList;
    return pesertaList.filter(
      (p) => p.nama.toLowerCase().includes(q) || p.nip.toLowerCase().includes(q),
    );
  }, [pesertaList, cari]);

  const pesertaAktif = useMemo(() => {
    if (pesertaTerfilter.length === 0) return null;
    return (
      pesertaTerfilter.find((p) => p.kegiatanPesertaId === terpilihId) ?? pesertaTerfilter[0]
    );
  }, [pesertaTerfilter, terpilihId]);

  if (pesertaList.length === 0) {
    return (
      <Card>
        <CardContent className="p-0">
          <TableEmptyState icon={BarChart3}>Belum ada peserta pada Target Jabatan ini.</TableEmptyState>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Toolbar pencarian & mode tampilan */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            placeholder="Cari nama atau NIP peserta..."
            className="pl-9"
          />
        </div>

        <div className="flex items-center gap-1 rounded-md border bg-muted/40 p-1">
          <Button
            type="button"
            variant={mode === "per-peserta" ? "default" : "ghost"}
            size="sm"
            onClick={() => setMode("per-peserta")}
            className="h-7 gap-1.5 px-2.5 text-xs"
          >
            <List className="size-3.5" /> Per Peserta
          </Button>
          <Button
            type="button"
            variant={mode === "semua" ? "default" : "ghost"}
            size="sm"
            onClick={() => setMode("semua")}
            className="h-7 gap-1.5 px-2.5 text-xs"
          >
            <LayoutGrid className="size-3.5" /> Semua Peserta ({pesertaTerfilter.length})
          </Button>
        </div>
      </div>

      {pesertaTerfilter.length === 0 ? (
        <Card>
          <CardContent className="p-0">
            <TableEmptyState icon={User}>Tidak ada peserta yang cocok dengan pencarian.</TableEmptyState>
          </CardContent>
        </Card>
      ) : mode === "per-peserta" ? (
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Kolom kiri: Daftar Peserta */}
          <Card className="lg:col-span-4">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center justify-between text-sm font-semibold">
                <span>Daftar Peserta</span>
                <span className="font-mono text-xs font-normal text-muted-foreground">
                  {pesertaTerfilter.length} peserta
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="max-h-[600px] divide-y overflow-y-auto">
                {pesertaTerfilter.map((p, idx) => {
                  const aktif = pesertaAktif?.kegiatanPesertaId === p.kegiatanPesertaId;
                  return (
                    <button
                      key={p.kegiatanPesertaId}
                      type="button"
                      onClick={() => setTerpilihId(p.kegiatanPesertaId)}
                      className={cn(
                        "flex w-full items-start justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/60",
                        aktif && "bg-primary/10 hover:bg-primary/15 border-l-2 border-l-primary",
                      )}
                    >
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span className="mt-0.5 w-5 shrink-0 font-mono text-xs text-muted-foreground">
                          {idx + 1}.
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-foreground">{p.nama}</div>
                          <div className="font-mono text-[11px] text-muted-foreground">{p.nip}</div>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <div className="font-mono text-xs font-semibold text-foreground">
                          {p.totalSkor !== null ? `${p.totalSkor.toFixed(2)} / ${p.totalStandar}` : "-"}
                        </div>
                        <div className="font-mono text-[11px] text-muted-foreground">
                          {p.jpm !== null ? `${(p.jpm * 100).toFixed(2)}%` : "-"}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Kolom kanan: Grafik Kompetensi Peserta Terpilih */}
          <Card className="lg:col-span-8">
            {pesertaAktif && (
              <>
                <CardHeader className="border-b pb-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <CardTitle className="text-lg">{pesertaAktif.nama}</CardTitle>
                      <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                        NIP {pesertaAktif.nip}
                        {pesertaAktif.jabatanSaatIni ? ` • ${pesertaAktif.jabatanSaatIni}` : ""}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <BadgeRekomendasi rekomendasi={pesertaAktif.lengkap ? pesertaAktif.rekomendasi : null} />
                      {pesertaAktif.lengkap ? (
                        <Badge variant="secondary">Lengkap</Badge>
                      ) : (
                        <Badge variant="outline">
                          {pesertaAktif.perKompetensi.some((k) => k.capaian > 0) ? "Sebagian" : "Belum dinilai"}
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Ringkasan Total Kompetensi vs Standar */}
                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-md border bg-muted/30 p-3">
                    <div>
                      <div className="text-[11px] text-muted-foreground">Total Capaian</div>
                      <div className="font-mono text-base font-bold text-sky-600 dark:text-sky-400">
                        {pesertaAktif.totalSkor !== null ? pesertaAktif.totalSkor.toFixed(2) : "-"}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-muted-foreground">Total Standar</div>
                      <div className="font-mono text-base font-bold text-[#3B629B] dark:text-blue-400">
                        {pesertaAktif.totalStandar !== null ? pesertaAktif.totalStandar : "-"}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-muted-foreground">JPM</div>
                      <div className="font-mono text-base font-bold text-foreground">
                        {pesertaAktif.jpm !== null ? `${(pesertaAktif.jpm * 100).toFixed(2)}%` : "-"}
                      </div>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pt-5">
                  <GrafikKompetensiChart
                    namaPeserta={pesertaAktif.nama}
                    data={pesertaAktif.perKompetensi}
                  />
                </CardContent>
              </>
            )}
          </Card>
        </div>
      ) : (
        /* Mode Semua Peserta */
        <div className="flex flex-col gap-5">
          {pesertaTerfilter.map((p, idx) => (
            <Card key={p.kegiatanPesertaId}>
              <CardHeader className="border-b pb-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <CardTitle className="text-base">
                      {idx + 1}. {p.nama}
                    </CardTitle>
                    <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                      NIP {p.nip}
                      {p.jabatanSaatIni ? ` • ${p.jabatanSaatIni}` : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-md border bg-muted/40 px-2.5 py-1 font-mono">
                      Total: <strong>{p.totalSkor !== null ? p.totalSkor.toFixed(2) : "-"}</strong> /{" "}
                      <strong>{p.totalStandar ?? "-"}</strong>
                    </span>
                    <span className="rounded-md border bg-muted/40 px-2.5 py-1 font-mono font-semibold">
                      JPM: {p.jpm !== null ? `${(p.jpm * 100).toFixed(2)}%` : "-"}
                    </span>
                    <BadgeRekomendasi rekomendasi={p.lengkap ? p.rekomendasi : null} />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-5">
                <GrafikKompetensiChart namaPeserta={p.nama} data={p.perKompetensi} />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
