import Link from "next/link";
import { ArrowRight, ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TableEmptyState } from "@/components/shared/table-empty-state";
import { InputCari } from "@/components/shared/input-cari";
import { ThUrut } from "@/components/shared/th-urut";
import { PaginationNav } from "@/components/shared/pagination-nav";
import { ubahQuery } from "@/lib/query-string";
import { daftarKegiatanPaged, type UrutkanKegiatan } from "@/features/kegiatan/queries";
import { pengaturanTerkunci, ringkasanStatusJabatan } from "@/features/kegiatan/service";
import { DialogBuatKegiatan } from "@/features/kegiatan/components/dialog-buat-kegiatan";
import { DialogHapusKegiatan } from "@/features/kegiatan/components/dialog-hapus-kegiatan";

function formatTanggal(tgl: Date | null) {
  return tgl ? tgl.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "-";
}

const UKURAN_HALAMAN = 10;

export default async function KegiatanPage({
  searchParams,
}: {
  searchParams: Promise<{ cari?: string; urutkan?: string; arah?: string; halaman?: string }>;
}) {
  const sp = await searchParams;
  const urutkan = (sp.urutkan as UrutkanKegiatan | undefined) ?? "createdAt";
  const arah = sp.arah === "asc" ? "asc" : "desc";
  const halaman = Math.max(1, Number(sp.halaman) || 1);

  const { data: kegiatan, totalHalaman, total } = await daftarKegiatanPaged({
    cari: sp.cari,
    urutkan,
    arah,
    halaman,
    ukuranHalaman: UKURAN_HALAMAN,
  });
  const buatHref = (override: Record<string, string | number | undefined>) => ubahQuery(sp, override);
  const nomorAwal = (halaman - 1) * UKURAN_HALAMAN;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Kegiatan Asesmen</h1>
        <DialogBuatKegiatan />
      </div>

      <Card>
        <CardContent className="p-0">
          {total === 0 ? (
            <TableEmptyState icon={ClipboardList}>
              Belum ada kegiatan asesmen. Klik &quot;Buat Kegiatan&quot; untuk memulai.
            </TableEmptyState>
          ) : (
            <>
              <div className="px-6 py-3">
                <InputCari placeholder="Cari judul kegiatan..." />
              </div>
              {kegiatan.length === 0 ? (
                <TableEmptyState icon={ClipboardList}>Tidak ada kegiatan yang cocok dengan pencarian.</TableEmptyState>
              ) : (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12 pl-6">No.</TableHead>
                        <ThUrut
                          field="judul"
                          label="Judul"
                          urutkanAktif={urutkan}
                          arahAktif={arah}
                          buatHref={(f, a) => buatHref({ urutkan: f, arah: a, halaman: undefined })}
                        />
                        <ThUrut
                          field="tanggalMulai"
                          label="Tanggal Mulai"
                          urutkanAktif={urutkan}
                          arahAktif={arah}
                          buatHref={(f, a) => buatHref({ urutkan: f, arah: a, halaman: undefined })}
                          className="px-4"
                        />
                        <ThUrut
                          field="tanggalSelesai"
                          label="Tanggal Selesai"
                          urutkanAktif={urutkan}
                          arahAktif={arah}
                          buatHref={(f, a) => buatHref({ urutkan: f, arah: a, halaman: undefined })}
                          className="px-4"
                        />
                        <TableHead className="px-4">Target Jabatan</TableHead>
                        <TableHead className="px-4">Peserta</TableHead>
                        <TableHead className="px-4">Status</TableHead>
                        <TableHead className="pr-6 text-right">Aksi</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {kegiatan.map((k, i) => (
                        <TableRow key={k.id}>
                          <TableCell className="pl-6 text-muted-foreground">{nomorAwal + i + 1}</TableCell>
                          <TableCell className="font-medium">{k.judul}</TableCell>
                          <TableCell className="px-4 text-muted-foreground">{formatTanggal(k.tanggalMulai)}</TableCell>
                          <TableCell className="px-4 text-muted-foreground">{formatTanggal(k.tanggalSelesai)}</TableCell>
                          <TableCell className="px-4">{k.jabatan.length}</TableCell>
                          <TableCell className="px-4">
                            {k.jabatan.reduce((total, j) => total + j._count.peserta, 0)}
                          </TableCell>
                          <TableCell className="px-4 text-muted-foreground">{ringkasanStatusJabatan(k.jabatan)}</TableCell>
                          <TableCell className="pr-6 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <DialogHapusKegiatan
                                kegiatanId={k.id}
                                judul={k.judul}
                                terkunci={k.jabatan.some((j) => pengaturanTerkunci(j.status))}
                              />
                              <Button variant="outline" size="sm" asChild>
                                <Link href={`/kegiatan/${k.id}`}>
                                  Buka <ArrowRight className="size-4" />
                                </Link>
                              </Button>
                            </div>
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
