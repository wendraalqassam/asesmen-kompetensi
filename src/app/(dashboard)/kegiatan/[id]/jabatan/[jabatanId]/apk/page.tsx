import { Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TableEmptyState } from "@/components/shared/table-empty-state";
import { daftarPesertaKegiatan } from "@/features/peserta/queries";
import { kegiatanJabatanById, kompetensiTerpilihJabatan, metodeTerpilihJabatan } from "@/features/kegiatan-jabatan/queries";
import { skorApkKegiatan } from "@/features/apk/queries";
import { BarisApk } from "@/features/apk/components/baris-apk";
import { DialogImportApk } from "@/features/apk/components/dialog-import-apk";

export default async function ApkPage({ params }: { params: Promise<{ id: string; jabatanId: string }> }) {
  const { id, jabatanId } = await params;

  const [peserta, kompetensi, skorMap, metodeList, jabatan] = await Promise.all([
    daftarPesertaKegiatan(jabatanId),
    kompetensiTerpilihJabatan(jabatanId),
    skorApkKegiatan(jabatanId),
    metodeTerpilihJabatan(jabatanId),
    kegiatanJabatanById(jabatanId),
  ]);
  const statusTerkunci = jabatan?.status === "review" || jabatan?.status === "final";
  const metodeApk = metodeList.find((m) => m.kode === "APK");
  const kompetensiIds = kompetensi.map((k) => k.id);

  return (
    <div className="flex flex-col gap-6">
      {metodeApk && (
        <div className="flex justify-end">
          <DialogImportApk kegiatanId={id} kegiatanJabatanId={jabatanId} disabled={statusTerkunci} />
        </div>
      )}

      {statusTerkunci && (
        <div className="rounded-md border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200">
          Target Jabatan ini sudah mencapai tahap <strong>{jabatan?.status}</strong>. Seluruh nilai APK telah dikunci dan tidak dapat diubah lagi.
        </div>
      )}

      <Card>
        <CardContent className="overflow-x-auto p-0">
          {!metodeApk ? (
            <TableEmptyState icon={Users}>
              Metode Asesmen Prediksi Kompetensi belum dipilih pada Target Jabatan ini. Aktifkan metode ini pada tab Matriks.
            </TableEmptyState>
          ) : peserta.length === 0 ? (
            <TableEmptyState icon={Users}>Belum ada peserta pada Target Jabatan ini.</TableEmptyState>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12 pl-6">No.</TableHead>
                  <TableHead className="min-w-40">Peserta</TableHead>
                  {kompetensi.map((k) => (
                    <TableHead key={k.id} className="text-center" title={k.nama}>
                      {k.kode}
                    </TableHead>
                  ))}
                  <TableHead className="pr-6" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {peserta.map((kp) => (
                  <BarisApk
                    key={kp.id}
                    kegiatanId={id}
                    kegiatanJabatanId={jabatanId}
                    kegiatanPesertaId={kp.id}
                    noUrut={kp.noUrut}
                    namaPeserta={kp.peserta.nama}
                    kompetensiIds={kompetensiIds}
                    skorAwal={skorMap.get(kp.id) ?? {}}
                    disabled={statusTerkunci}
                  />
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

