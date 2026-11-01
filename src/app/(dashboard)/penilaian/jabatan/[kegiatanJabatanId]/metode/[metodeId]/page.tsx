import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TableEmptyState } from "@/components/shared/table-empty-state";
import { InputCari } from "@/components/shared/input-cari";
import { PaginationNav } from "@/components/shared/pagination-nav";
import { ubahQuery } from "@/lib/query-string";
import { sesiAktifView } from "@/features/auth/peran-aktif";
import { konteksTugasMetode, tugasAsesorPerMetode, type BarisTugasMetode } from "@/features/penilaian/queries";
import { BadgeStatusKegiatan } from "@/features/kegiatan/components/badge-status-kegiatan";
import { Breadcrumb } from "@/components/shared/breadcrumb";
import { adalahAdmin } from "@/lib/types";

const LABEL_STATUS: Record<BarisTugasMetode["status"], string> = {
  belum: "Belum Dikerjakan",
  draft: "Draf",
  selesai: "Selesai",
};
const VARIAN_STATUS: Record<BarisTugasMetode["status"], "outline" | "secondary" | "default"> = {
  belum: "outline",
  draft: "secondary",
  selesai: "default",
};

export default async function TugasMetodePage({
  params,
  searchParams,
}: {
  params: Promise<{ kegiatanJabatanId: string; metodeId: string }>;
  searchParams: Promise<{ cari?: string; halaman?: string }>;
}) {
  const { kegiatanJabatanId, metodeId } = await params;
  const sp = await searchParams;
  const halaman = Math.max(1, Number(sp.halaman) || 1);

  const sesi = await sesiAktifView();
  if (!sesi.id) notFound();

  const konteks = await konteksTugasMetode(kegiatanJabatanId, Number(metodeId));
  if (!konteks) notFound();
  const { kegiatanJabatan, metode } = konteks;

  if (
    !adalahAdmin(sesi.role) &&
    (kegiatanJabatan.status === "final" ||
      kegiatanJabatan.status === "draft" ||
      kegiatanJabatan.status === "persiapan")
  ) {
    notFound();
  }

  const { data: tugas, total, totalHalaman } = await tugasAsesorPerMetode(sesi.id, kegiatanJabatanId, Number(metodeId), {
    cari: sp.cari,
    halaman,
  });
  // Asesor (bukan admin) yang tidak punya tugas SAMA SEKALI di kombinasi
  // Target Jabatan+Simulasi ini (mis. menebak/mengubah URL manual) tidak
  // boleh diperlihatkan info Target Jabatan-nya sama sekali — beda dari
  // "hasil pencarian kosong" yang memang boleh tampil apa adanya.
  if (total === 0 && !sp.cari && !adalahAdmin(sesi.role)) notFound();

  const buatHref = (override: Record<string, string | number | undefined>) => ubahQuery(sp, override);

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumb
        items={[
          { label: "Penilaian Saya", href: "/penilaian" },
          { label: kegiatanJabatan.kegiatan.judul },
          { label: kegiatanJabatan.namaJabatan },
          { label: metode.nama },
        ]}
      />

      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">{metode.nama}</h1>
        <BadgeStatusKegiatan status={kegiatanJabatan.status} />
      </div>

      {kegiatanJabatan.status !== "berlangsung" && (
        <p className="rounded-md border border-amber-500/30 bg-amber-500/5 px-4 py-2 text-sm text-amber-600 dark:text-amber-400">
          {kegiatanJabatan.status === "final"
            ? "Target Jabatan ini sudah final — penilaian tidak lagi bisa diisi."
            : "Penilaian belum bisa diisi — Target Jabatan ini belum berstatus \"Berlangsung\"."}
        </p>
      )}

      <Card>
        <CardContent className="overflow-x-auto p-0">
          {total === 0 && !sp.cari ? (
            <TableEmptyState icon={Users}>Belum ada peserta yang ditugaskan kepada Anda pada Simulasi ini.</TableEmptyState>
          ) : (
            <>
              <div className="px-6 py-3">
                <InputCari placeholder="Cari nama peserta..." />
              </div>
              {tugas.length === 0 ? (
                <TableEmptyState icon={Users}>Tidak ada peserta yang cocok dengan pencarian.</TableEmptyState>
              ) : (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12 pl-6">No.</TableHead>
                        <TableHead>Peserta</TableHead>
                        <TableHead>NIP</TableHead>
                        <TableHead>Progres</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="pr-6 text-right">Aksi</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {tugas.map((t, i) => (
                        <TableRow key={t.id}>
                          <TableCell className="pl-6 text-muted-foreground">
                            {t.noUrut ?? (halaman - 1) * 20 + i + 1}
                          </TableCell>
                          <TableCell className="font-medium">{t.nama}</TableCell>
                          <TableCell className="font-mono text-muted-foreground">{t.nip}</TableCell>
                          <TableCell className="font-mono text-sm text-muted-foreground">{t.progres}</TableCell>
                          <TableCell>
                            <Badge variant={VARIAN_STATUS[t.status]}>{LABEL_STATUS[t.status]}</Badge>
                          </TableCell>
                          <TableCell className="pr-6 text-right">
                            <Button
                              variant="secondary"
                              size="icon"
                              title="Buka penilaian"
                              className="bg-primary/20 text-primary hover:bg-primary hover:text-white"
                              asChild
                            >
                              <Link href={`/penilaian/${t.id}`}>
                                <ArrowRight className="size-4" />
                              </Link>
                            </Button>
                          </TableCell>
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
