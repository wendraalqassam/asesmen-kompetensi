import { notFound } from "next/navigation";
import { BarChart3, Download } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { TableEmptyState } from "@/components/shared/table-empty-state";
import { InputCari } from "@/components/shared/input-cari";
import { PaginationNav } from "@/components/shared/pagination-nav";
import { ubahQuery } from "@/lib/query-string";
import { kegiatanJabatanById } from "@/features/kegiatan-jabatan/queries";
import { arsipKonfigurasiJabatan, rekapKegiatanJabatan, terapkanFilterRekap, type UrutkanRekap } from "@/features/hasil/queries";
import { TabelRekap } from "@/features/hasil/components/tabel-rekap";
import { DialogArsipKonfigurasi } from "@/features/hasil/components/dialog-arsip-konfigurasi";
import { TombolAjukanTtd } from "@/features/dokumen/components/tombol-ajukan-ttd";

export default async function RekapPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; jabatanId: string }>;
  searchParams: Promise<{ cari?: string; urutkan?: string; arah?: string; halaman?: string }>;
}) {
  const { id, jabatanId } = await params;
  const sp = await searchParams;
  const jabatan = await kegiatanJabatanById(jabatanId); // di-cache — sudah diambil layout
  if (!jabatan) notFound();

  const urutkan = (sp.urutkan as UrutkanRekap | undefined) ?? "jpm";
  const arah = sp.arah === "asc" ? "asc" : "desc";
  const halaman = Math.max(1, Number(sp.halaman) || 1);

  const rekapSemua = await rekapKegiatanJabatan(jabatanId);
  const { data: rekap, totalHalaman } = terapkanFilterRekap(rekapSemua, { cari: sp.cari, urutkan, arah, halaman });
  const buatHref = (override: Record<string, string | number | undefined>) => ubahQuery(sp, override);
  const arsip = jabatan.status === "final" ? await arsipKonfigurasiJabatan(jabatanId) : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-end">
        <div className="flex items-center gap-2">
          <Badge variant={jabatan.status === "final" ? "default" : "outline"}>
            {jabatan.status === "final" ? "Hasil Final (snapshot)" : "Hasil Sementara (live)"}
          </Badge>
          {rekapSemua.length > 0 && (
            <Button variant="outline" size="sm" asChild>
              <a href={`/api/kegiatan/${id}/jabatan/${jabatanId}/export`}>
                <Download className="size-4" /> Unduh Excel
              </a>
            </Button>
          )}
          {arsip && (
            <DialogArsipKonfigurasi
              namaJabatan={jabatan.namaJabatan}
              dibuatPada={arsip.dibuatPada.toISOString()}
              dibuatOlehNama={arsip.dibuatOlehNama}
              data={arsip.data}
            />
          )}
          {jabatan.status === "final" && <TombolAjukanTtd kegiatanId={id} kegiatanJabatanId={jabatanId} />}
        </div>
      </div>

      <Card>
        <CardContent className="overflow-x-auto p-0">
          {rekapSemua.length === 0 ? (
            <TableEmptyState icon={BarChart3}>Belum ada peserta pada Target Jabatan ini.</TableEmptyState>
          ) : (
            <>
              <div className="px-6 py-3">
                <InputCari placeholder="Cari nama peserta..." />
              </div>
              {rekap.length === 0 ? (
                <TableEmptyState icon={BarChart3}>Tidak ada peserta yang cocok dengan pencarian.</TableEmptyState>
              ) : (
                <>
                  <TabelRekap
                    rekap={rekap}
                    mulaiNomor={(halaman - 1) * 10 + 1}
                    sort={{
                      urutkanAktif: urutkan,
                      arahAktif: arah,
                      searchParams: sp,
                    }}
                  />
                  <PaginationNav halaman={halaman} totalHalaman={totalHalaman} buatHref={(h) => buatHref({ halaman: h })} />
                </>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {jabatan.status !== "final" && (
        <p className="text-xs text-muted-foreground">
          Angka di atas dihitung langsung dari penilaian yang sudah disubmit dan dapat berubah selama Target
          Jabatan berjalan. Nilai menjadi permanen setelah difinalisasi (tahap &quot;Review&quot; →
          &quot;Finalisasi&quot;).
        </p>
      )}
    </div>
  );
}
