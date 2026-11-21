import Link from "next/link";
import { FileCheck2, FileSignature } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TableEmptyState } from "@/components/shared/table-empty-state";
import { dokumenMenungguTtd, dokumenTertandatangani } from "@/features/dokumen/queries";
import { DialogTandaTangan } from "@/features/dokumen/components/dialog-tanda-tangan";

const FORMAT_WAKTU = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

export default async function TandaTanganPage() {
  const [menunggu, sudahTtd] = await Promise.all([dokumenMenungguTtd(), dokumenTertandatangani()]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Tanda Tangan</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <FileSignature className="size-4" /> Menunggu Tanda Tangan
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {menunggu.length === 0 ? (
            <TableEmptyState icon={FileSignature}>Tidak ada dokumen menunggu tanda tangan.</TableEmptyState>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Dokumen</TableHead>
                  <TableHead>Kegiatan</TableHead>
                  <TableHead>Diajukan</TableHead>
                  <TableHead className="pr-6 text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {menunggu.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell className="pl-6">
                      <a href={`/api/dokumen/${d.id}/unduh`} target="_blank" rel="noreferrer" className="font-medium hover:underline">
                        {d.namaFile}
                      </a>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {d.kegiatanJabatan
                        ? `${d.kegiatanJabatan.kegiatan.judul} — ${d.kegiatanJabatan.namaJabatan}`
                        : "-"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{FORMAT_WAKTU.format(d.createdAt)}</TableCell>
                    <TableCell className="pr-6 text-right">
                      <DialogTandaTangan dokumenId={d.id} namaFile={d.namaFile} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <FileCheck2 className="size-4" /> Sudah Ditandatangani
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {sudahTtd.length === 0 ? (
            <TableEmptyState icon={FileCheck2}>Belum ada dokumen yang ditandatangani.</TableEmptyState>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Dokumen</TableHead>
                  <TableHead>Kegiatan</TableHead>
                  <TableHead>Ditandatangani</TableHead>
                  <TableHead className="pr-6 text-right">Verifikasi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sudahTtd.map((d) => {
                  const ttd = d.ttd[0];
                  return (
                    <TableRow key={d.id}>
                      <TableCell className="pl-6">
                        {ttd ? (
                          <a
                            href={`/api/dokumen/${d.id}/unduh?ditandatangani=1`}
                            target="_blank"
                            rel="noreferrer"
                            className="font-medium hover:underline"
                          >
                            {d.namaFile}
                          </a>
                        ) : (
                          d.namaFile
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                      {d.kegiatanJabatan
                        ? `${d.kegiatanJabatan.kegiatan.judul} — ${d.kegiatanJabatan.namaJabatan}`
                        : "-"}
                    </TableCell>
                      <TableCell className="text-muted-foreground">
                        {ttd ? FORMAT_WAKTU.format(ttd.signedAt) : "-"}
                      </TableCell>
                      <TableCell className="pr-6 text-right">
                        {ttd ? (
                          <Button variant="ghost" size="sm" asChild>
                            <Link href={`/verify/${ttd.kodeVerifikasi}`} target="_blank">
                              <Badge variant="outline" className="font-mono">
                                {ttd.kodeVerifikasi}
                              </Badge>
                            </Link>
                          </Button>
                        ) : (
                          "-"
                        )}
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
