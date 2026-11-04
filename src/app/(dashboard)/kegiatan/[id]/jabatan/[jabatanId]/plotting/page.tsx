import Link from "next/link";
import { UserCog, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TableEmptyState } from "@/components/shared/table-empty-state";
import { InputCari } from "@/components/shared/input-cari";
import { ThUrut } from "@/components/shared/th-urut";
import { PaginationNav } from "@/components/shared/pagination-nav";
import { ubahQuery } from "@/lib/query-string";
import { cn } from "@/lib/utils";
import { kegiatanJabatanById, metodeAsesorJabatan } from "@/features/kegiatan-jabatan/queries";
import { daftarAsesor, daftarPlottingPaged, type StatusPlotting, type UrutkanPlotting } from "@/features/penugasan/queries";
import { SelectAsesor } from "@/features/penugasan/components/select-asesor";
import { DialogImportPlotting } from "@/features/penugasan/components/dialog-import-plotting";
import { DialogPlottingOtomatis } from "@/features/penugasan/components/dialog-plotting-otomatis";

const FILTER_STATUS: { value: StatusPlotting | undefined; label: string }[] = [
  { value: undefined, label: "Semua" },
  { value: "belum", label: "Belum Diplot" },
  { value: "sudah", label: "Sudah Diplot" },
];

export default async function PlottingPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; jabatanId: string }>;
  searchParams: Promise<{ cari?: string; status?: string; urutkan?: string; arah?: string; halaman?: string }>;
}) {
  const { id, jabatanId } = await params;
  const sp = await searchParams;
  const urutkan = (sp.urutkan as UrutkanPlotting | undefined) ?? "noUrut";
  const arah = sp.arah === "desc" ? "desc" : "asc";
  const halaman = Math.max(1, Number(sp.halaman) || 1);
  const status = sp.status === "sudah" || sp.status === "belum" ? sp.status : undefined;

  const [metode, asesor, jabatan] = await Promise.all([
    metodeAsesorJabatan(jabatanId),
    daftarAsesor(),
    kegiatanJabatanById(jabatanId),
  ]);
  const statusTerkunci = jabatan?.status === "review" || jabatan?.status === "final";
  const metodeIds = metode.map((m) => m.id);
  const { data: peserta, semuaPeserta, totalHalaman } = await daftarPlottingPaged(jabatanId, metodeIds, {
    cari: sp.cari,
    status,
    urutkan,
    arah,
    halaman,
  });
  const buatHref = (override: Record<string, string | number | undefined>) => ubahQuery(sp, override);

  const belumAdaPeserta = semuaPeserta.length === 0;

  return (
    <div className="flex flex-col gap-6">
      {!belumAdaPeserta && metode.length > 0 && asesor.length > 0 && (
        <div className="flex flex-wrap items-center justify-end gap-2">
          <DialogPlottingOtomatis
            kegiatanId={id}
            kegiatanJabatanId={jabatanId}
            peserta={semuaPeserta}
            metode={metode}
            asesor={asesor}
            disabled={statusTerkunci}
          />
          <DialogImportPlotting kegiatanId={id} kegiatanJabatanId={jabatanId} disabled={statusTerkunci} />
        </div>
      )}

      {statusTerkunci && (
        <div className="rounded-md border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200">
          Target Jabatan ini sudah mencapai tahap <strong>{jabatan?.status}</strong>. Seluruh penugasan asesor telah dikunci dan tidak dapat diubah lagi.
        </div>
      )}

      <Card>
        <CardContent className="overflow-x-auto p-0">
          {belumAdaPeserta ? (
            <TableEmptyState icon={Users}>
              Belum ada peserta pada Target Jabatan ini. Tambahkan peserta terlebih dahulu.
            </TableEmptyState>
          ) : asesor.length === 0 ? (
            <TableEmptyState icon={UserCog}>Belum ada akun asesor terdaftar.</TableEmptyState>
          ) : metode.length === 0 ? (
            <TableEmptyState icon={UserCog}>
              Belum ada metode simulasi (butuh asesor) yang dipilih pada tab Matriks.
            </TableEmptyState>
          ) : (
            <>
              <div className="flex flex-col gap-3 px-6 py-3 sm:flex-row sm:items-center sm:justify-between">
                <InputCari placeholder="Cari nama peserta, NIP, atau nama asesor..." />
                <div className="flex items-center gap-1">
                  {FILTER_STATUS.map((f) => (
                    <Link
                      key={f.label}
                      href={buatHref({ status: f.value, halaman: undefined })}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs transition-colors",
                        status === f.value
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border text-muted-foreground hover:bg-muted",
                      )}
                    >
                      {f.label}
                    </Link>
                  ))}
                </div>
              </div>
              {peserta.length === 0 ? (
                <TableEmptyState icon={Users}>Tidak ada peserta yang cocok dengan pencarian/filter.</TableEmptyState>
              ) : (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <ThUrut
                          field="noUrut"
                          label="No."
                          urutkanAktif={urutkan}
                          arahAktif={arah}
                          buatHref={(f, a) => buatHref({ urutkan: f, arah: a, halaman: undefined })}
                          className="w-12 pl-6"
                        />
                        <ThUrut
                          field="nama"
                          label="Peserta"
                          urutkanAktif={urutkan}
                          arahAktif={arah}
                          buatHref={(f, a) => buatHref({ urutkan: f, arah: a, halaman: undefined })}
                          className="min-w-40"
                        />
                        <ThUrut
                          field="nip"
                          label="NIP"
                          urutkanAktif={urutkan}
                          arahAktif={arah}
                          buatHref={(f, a) => buatHref({ urutkan: f, arah: a, halaman: undefined })}
                        />
                        <ThUrut
                          field="status"
                          label="Status"
                          urutkanAktif={urutkan}
                          arahAktif={arah}
                          buatHref={(f, a) => buatHref({ urutkan: f, arah: a, halaman: undefined })}
                        />
                        {metode.map((m, i) => (
                          <TableHead key={m.id} className={cn("min-w-40", i === metode.length - 1 && "pr-6")}>
                            {m.nama}
                          </TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {peserta.map((kp) => (
                        <TableRow key={kp.kegiatanPesertaId}>
                          <TableCell className="pl-6 text-muted-foreground">{kp.noUrut}</TableCell>
                          <TableCell className="font-medium">{kp.nama}</TableCell>
                          <TableCell className="font-mono text-muted-foreground">{kp.nip}</TableCell>
                          <TableCell>
                            {kp.status === "sudah" ? (
                              <Badge variant="secondary">Sudah Diplot</Badge>
                            ) : (
                              <Badge variant="outline">Belum Diplot</Badge>
                            )}
                          </TableCell>
                          {metode.map((m, i) => (
                            <TableCell key={m.id} className={i === metode.length - 1 ? "pr-6" : undefined}>
                              <SelectAsesor
                                kegiatanId={id}
                                kegiatanJabatanId={jabatanId}
                                kegiatanPesertaId={kp.kegiatanPesertaId}
                                metodeId={m.id}
                                asesorTerpilih={kp.asesorPerMetode[m.id]?.id ?? null}
                                daftarAsesor={asesor}
                                disabled={statusTerkunci}
                              />
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  <PaginationNav halaman={halaman} totalHalaman={totalHalaman} buatHref={(h) => buatHref({ halaman: h })} />
                </>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
