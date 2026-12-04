"use client";

import { useMemo, useState } from "react";
import { BarChart3, ChevronLeft, ChevronRight, LayoutGrid, List, Search, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TableEmptyState } from "@/components/shared/table-empty-state";
import { BadgeRekomendasi } from "@/features/hasil/components/badge-rekomendasi";
import { GrafikKompetensiChart } from "@/features/hasil/components/grafik-kompetensi-chart";
import type { PesertaGrafikKompetensi } from "@/features/hasil/queries";

type UrutanGrafik = "noUrut" | "jpm" | "nama";

interface Props {
  pesertaList: PesertaGrafikKompetensi[];
}

export function GrafikKompetensiView({ pesertaList }: Props) {
  const [cari, setCari] = useState("");
  const [mode, setMode] = useState<"per-peserta" | "semua">("per-peserta");
  const [urutan, setUrutan] = useState<UrutanGrafik>("noUrut");
  const [terpilihId, setTerpilihId] = useState<string>(pesertaList[0]?.kegiatanPesertaId ?? "");

  const pesertaTerurut = useMemo(() => {
    const salinan = [...pesertaList];
    if (urutan === "jpm") {
      salinan.sort((a, b) => {
        const va = a.jpm ?? -1;
        const vb = b.jpm ?? -1;
        if (va !== vb) return vb - va;
        const sa = a.totalSkor ?? -1;
        const sb = b.totalSkor ?? -1;
        if (sa !== sb) return sb - sa;
        return a.nama.localeCompare(b.nama, "id");
      });
    } else if (urutan === "nama") {
      salinan.sort((a, b) => a.nama.localeCompare(b.nama, "id"));
    } else {
      salinan.sort((a, b) => {
        const na = a.noUrut ?? Number.MAX_SAFE_INTEGER;
        const nb = b.noUrut ?? Number.MAX_SAFE_INTEGER;
        if (na !== nb) return na - nb;
        return a.nama.localeCompare(b.nama, "id");
      });
    }
    return salinan;
  }, [pesertaList, urutan]);

  const pesertaTerfilter = useMemo(() => {
    if (mode !== "semua") return pesertaTerurut;
    const q = cari.trim().toLowerCase();
    if (!q) return pesertaTerurut;
    return pesertaTerurut.filter(
      (p) => p.nama.toLowerCase().includes(q) || p.nip.toLowerCase().includes(q),
    );
  }, [pesertaTerurut, cari, mode]);

  const indexAktif = useMemo(() => {
    if (pesertaTerurut.length === 0) return -1;
    const idx = pesertaTerurut.findIndex((p) => p.kegiatanPesertaId === terpilihId);
    return idx >= 0 ? idx : 0;
  }, [pesertaTerurut, terpilihId]);

  const pesertaAktif = indexAktif >= 0 ? pesertaTerurut[indexAktif] : null;

  function pilihSebelumnya() {
    if (indexAktif > 0) {
      setTerpilihId(pesertaTerurut[indexAktif - 1].kegiatanPesertaId);
    }
  }

  function pilihBerikutnya() {
    if (indexAktif >= 0 && indexAktif < pesertaTerurut.length - 1) {
      setTerpilihId(pesertaTerurut[indexAktif + 1].kegiatanPesertaId);
    }
  }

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
      {/* Toolbar pilih peserta / cari, urutan, & mode tampilan */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {mode === "per-peserta" ? (
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <Select
              value={pesertaAktif?.kegiatanPesertaId ?? ""}
              onValueChange={(v) => setTerpilihId(v)}
            >
              <SelectTrigger className="w-full sm:w-[360px]">
                <SelectValue placeholder="Pilih peserta..." />
              </SelectTrigger>
              <SelectContent position="popper" align="start" className="max-h-80">
                {pesertaTerurut.map((p, idx) => {
                  const nomor = p.noUrut ?? idx + 1;
                  const jpmTeks = p.jpm !== null ? `${(p.jpm * 100).toFixed(2)}%` : "-";
                  return (
                    <SelectItem key={p.kegiatanPesertaId} value={p.kegiatanPesertaId}>
                      <span className="font-mono text-xs text-muted-foreground">{nomor}.</span>
                      <span className="font-medium">{p.nama}</span>
                      <span className="font-mono text-xs text-muted-foreground">({jpmTeks})</span>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>

            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-9"
                onClick={pilihSebelumnya}
                disabled={indexAktif <= 0}
                title="Peserta sebelumnya"
              >
                <ChevronLeft className="size-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-9"
                onClick={pilihBerikutnya}
                disabled={indexAktif < 0 || indexAktif >= pesertaTerurut.length - 1}
                title="Peserta berikutnya"
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        ) : (
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={cari}
              onChange={(e) => setCari(e.target.value)}
              placeholder="Cari nama atau NIP peserta..."
              className="pl-9"
            />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Select value={urutan} onValueChange={(v) => setUrutan(v as UrutanGrafik)}>
            <SelectTrigger size="sm" className="w-[175px] text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" align="end">
              <SelectItem value="noUrut">Urut: No. Urut</SelectItem>
              <SelectItem value="jpm">Urut: JPM Tertinggi</SelectItem>
              <SelectItem value="nama">Urut: Nama (A–Z)</SelectItem>
            </SelectContent>
          </Select>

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
              <LayoutGrid className="size-3.5" /> Semua ({pesertaList.length})
            </Button>
          </div>
        </div>
      </div>

      {mode === "per-peserta" ? (
        pesertaAktif && (
          <Card>
            <CardHeader className="border-b pb-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <CardTitle className="text-lg">
                    <span className="mr-2 font-mono text-base font-normal text-muted-foreground">
                      {pesertaAktif.noUrut ?? indexAktif + 1}.
                    </span>
                    {pesertaAktif.nama}
                  </CardTitle>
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
          </Card>
        )
      ) : pesertaTerfilter.length === 0 ? (
        <Card>
          <CardContent className="p-0">
            <TableEmptyState icon={User}>Tidak ada peserta yang cocok dengan pencarian.</TableEmptyState>
          </CardContent>
        </Card>
      ) : (
        /* Mode Semua Peserta */
        <div className="flex flex-col gap-5">
          {pesertaTerfilter.map((p, idx) => (
            <Card key={p.kegiatanPesertaId}>
              <CardHeader className="border-b pb-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <CardTitle className="text-base">
                      {p.noUrut ?? idx + 1}. {p.nama}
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
