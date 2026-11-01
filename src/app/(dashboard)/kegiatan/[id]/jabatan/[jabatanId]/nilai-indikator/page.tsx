import Link from "next/link";
import { ListChecks, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TableEmptyState } from "@/components/shared/table-empty-state";
import { daftarSkalaNilai, kompetensiBelumTerpetakan } from "@/features/nilai-indikator/queries";
import { kegiatanJabatanById } from "@/features/kegiatan-jabatan/queries";
import { pengaturanTerkunci } from "@/features/kegiatan/service";

export default async function NilaiIndikatorPage({
  params,
}: {
  params: Promise<{ id: string; jabatanId: string }>;
}) {
  const { id, jabatanId } = await params;
  const [jabatan, skala, belumTerpetakan] = await Promise.all([
    kegiatanJabatanById(jabatanId), // di-cache — sudah diambil layout
    daftarSkalaNilai(jabatanId),
    kompetensiBelumTerpetakan(jabatanId),
  ]);
  const terkunci = pengaturanTerkunci(jabatan?.status ?? "draft");
  // Semua kompetensi Target Jabatan ini sudah punya Skala Nilai — tidak ada
  // lagi yang bisa dipetakan ke skala baru (lihat validasi di service.ts).
  const semuaTerpetakan = (jabatan?.kompetensi.length ?? 0) > 0 && belumTerpetakan.length === 0;

  return (
    <div className="flex flex-col gap-4">
      {!terkunci && !semuaTerpetakan && (
        <div className="flex justify-end">
          <Button asChild>
            <Link href={`/kegiatan/${id}/jabatan/${jabatanId}/nilai-indikator/baru`}>
              <Plus className="size-4" /> Buat Skala Nilai
            </Link>
          </Button>
        </div>
      )}

      {belumTerpetakan.length > 0 && (
        <p className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-2 text-sm text-destructive">
          Kompetensi berikut belum punya Skala Nilai: {belumTerpetakan.map((k) => k.nama).join(", ")}
        </p>
      )}

      <Card>
        <CardContent className="p-0">
          {skala.length === 0 ? (
            <TableEmptyState icon={ListChecks}>Belum ada Skala Nilai pada Target Jabatan ini.</TableEmptyState>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Nama Skala Nilai</TableHead>
                  <TableHead>Jumlah Opsi</TableHead>
                  <TableHead className="min-w-64">Dipakai di</TableHead>
                  <TableHead className="pr-6 text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {skala.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="pl-6 font-medium">{s.nama}</TableCell>
                    <TableCell className="text-muted-foreground">{s.jumlahOpsi}</TableCell>
                    <TableCell>
                      {s.kompetensi.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {s.kompetensi.map((nama) => (
                            <Badge key={nama} variant="secondary">
                              {nama}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <Badge variant="outline" className="border-destructive/30 text-destructive">
                          Belum dipetakan
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="pr-6 text-right">
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/kegiatan/${id}/jabatan/${jabatanId}/nilai-indikator/${s.id}`}>Edit</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
