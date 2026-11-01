import { Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TableEmptyState } from "@/components/shared/table-empty-state";
import { daftarPesertaKegiatan } from "@/features/peserta/queries";
import { kegiatanJabatanById, kompetensiTerpilihJabatan, metodeTerpilihJabatan } from "@/features/kegiatan-jabatan/queries";
import { skorSjtKegiatan } from "@/features/sjt/queries";
import { BarisSjt } from "@/features/sjt/components/baris-sjt";
import { DialogImportSjt } from "@/features/sjt/components/dialog-import-sjt";

export default async function SjtPage({ params }: { params: Promise<{ id: string; jabatanId: string }> }) {
  const { id, jabatanId } = await params;

  const [peserta, kompetensi, skorMap, metodeList, jabatan] = await Promise.all([
    daftarPesertaKegiatan(jabatanId),
    kompetensiTerpilihJabatan(jabatanId),
    skorSjtKegiatan(jabatanId),
    metodeTerpilihJabatan(jabatanId),
    kegiatanJabatanById(jabatanId),
  ]);
  const statusTerkunci = jabatan?.status === "review" || jabatan?.status === "final";
  const metodeSjt = metodeList.find((m) => m.kode === "SJT");
  const kompetensiIds = kompetensi.map((k) => k.id);

  return (
    <div className="flex flex-col gap-6">
      {metodeSjt && (
        <div className="flex justify-end">
          <DialogImportSjt kegiatanId={id} kegiatanJabatanId={jabatanId} disabled={statusTerkunci} />
        </div>
      )}

      {statusTerkunci && (
        <div className="rounded-md border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200">
          Target Jabatan ini sudah mencapai tahap <strong>{jabatan?.status}</strong>. Seluruh nilai SJT telah dikunci dan tidak dapat diubah lagi.
        </div>
      )}

      <Card>
        <CardContent className="overflow-x-auto p-0">
          {!metodeSjt ? (
            <TableEmptyState icon={Users}>
              Metode Situational Judgement Test belum dipilih pada Target Jabatan ini. Aktifkan metode ini pada tab Matriks.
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
                  <BarisSjt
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
