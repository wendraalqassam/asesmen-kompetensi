import { Send } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TableEmptyState } from "@/components/shared/table-empty-state";
import { bacaPengaturanSmtp, bacaPengaturanWa, daftarNotifikasiTerbaru } from "@/features/notifikasi/queries";
import { FormSmtp } from "@/features/notifikasi/components/form-smtp";
import { PemilihProviderWa } from "@/features/notifikasi/components/pemilih-provider-wa";
import { PanelStatusWa } from "@/features/notifikasi/components/panel-status-wa";
import { FormUjiKirim } from "@/features/notifikasi/components/form-uji-kirim";

const FORMAT_WAKTU = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});
const VARIAN_STATUS = { antri: "outline", terkirim: "default", gagal: "destructive" } as const;

export default async function PengaturanNotifikasiPage() {
  const [smtp, wa, riwayat] = await Promise.all([bacaPengaturanSmtp(), bacaPengaturanWa(), daftarNotifikasiTerbaru()]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Pengaturan Notifikasi</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>SMTP</CardTitle>
        </CardHeader>
        <CardContent>
          <FormSmtp awal={smtp} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>WhatsApp</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <PemilihProviderWa awal={wa.provider} />
          <div className="rounded-md border p-4">
            <PanelStatusWa />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Uji Kirim</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div>
            <p className="mb-1 text-xs font-medium text-muted-foreground">Email</p>
            <FormUjiKirim kanal="email" />
          </div>
          <div>
            <p className="mb-1 text-xs font-medium text-muted-foreground">WhatsApp</p>
            <FormUjiKirim kanal="whatsapp" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Riwayat Notifikasi</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {riwayat.length === 0 ? (
            <TableEmptyState icon={Send}>Belum ada notifikasi terkirim.</TableEmptyState>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Waktu</TableHead>
                  <TableHead>Kanal</TableHead>
                  <TableHead>Tujuan</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="pr-6">Keterangan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {riwayat.map((n) => (
                  <TableRow key={n.id}>
                    <TableCell className="pl-6 whitespace-nowrap text-muted-foreground">
                      {FORMAT_WAKTU.format(n.createdAt)}
                    </TableCell>
                    <TableCell className="capitalize">{n.kanal}</TableCell>
                    <TableCell className="font-mono text-xs">{n.penerima}</TableCell>
                    <TableCell>
                      <Badge variant={VARIAN_STATUS[n.status]}>{n.status}</Badge>
                    </TableCell>
                    <TableCell className="max-w-xs truncate pr-6 text-xs text-muted-foreground">
                      {n.error ?? "-"}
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
