import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TableEmptyState } from "@/components/shared/table-empty-state";
import { kegiatanById } from "@/features/kegiatan/queries";
import { pengaturanTerkunci } from "@/features/kegiatan/service";
import { BadgeStatusKegiatan } from "@/features/kegiatan/components/badge-status-kegiatan";
import { DialogTambahJabatan } from "@/features/kegiatan-jabatan/components/dialog-tambah-jabatan";
import { DialogHapusJabatan } from "@/features/kegiatan-jabatan/components/dialog-hapus-jabatan";
import { Breadcrumb } from "@/components/shared/breadcrumb";

export default async function DetailKegiatanPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const kegiatan = await kegiatanById(id); // di-cache — sudah diambil layout, tidak query ulang
  if (!kegiatan) notFound();

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumb
        items={[
          { label: "Kegiatan Asesmen", href: "/kegiatan" },
          { label: kegiatan.judul },
        ]}
      />

      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">{kegiatan.judul}</h1>
        <DialogTambahJabatan kegiatanId={kegiatan.id} />
      </div>

      <Card>
        <CardContent className="p-0">
          {kegiatan.jabatan.length === 0 ? (
            <TableEmptyState icon={Briefcase}>
              Belum ada Target Jabatan. Klik &quot;Tambah Target Jabatan&quot; untuk memulai.
            </TableEmptyState>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Nama Jabatan</TableHead>
                  <TableHead>Peserta</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="pr-6 text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {kegiatan.jabatan.map((j) => (
                  <TableRow key={j.id}>
                    <TableCell className="pl-6 font-medium">{j.namaJabatan}</TableCell>
                    <TableCell>{j._count.peserta}</TableCell>
                    <TableCell>
                      <BadgeStatusKegiatan status={j.status} />
                    </TableCell>
                    <TableCell className="pr-6 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <DialogHapusJabatan
                          kegiatanId={id}
                          kegiatanJabatanId={j.id}
                          namaJabatan={j.namaJabatan}
                          terkunci={pengaturanTerkunci(j.status)}
                        />
                        <Button variant="outline" size="sm" asChild>
                          <Link href={`/kegiatan/${id}/jabatan/${j.id}`}>
                            Buka <ArrowRight className="size-4" />
                          </Link>
                        </Button>
                      </div>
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
