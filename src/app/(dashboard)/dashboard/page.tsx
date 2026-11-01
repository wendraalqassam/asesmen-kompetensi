import Link from "next/link";
import { CheckCircle2, ClipboardList } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TableEmptyState } from "@/components/shared/table-empty-state";
import { sesiAktifView } from "@/features/auth/peran-aktif";
import { distribusiRekomendasi, distribusiStatusJabatan, statistikAdmin } from "@/features/dashboard/queries";
import { ChartBarHorizontal, type BarDatum } from "@/features/dashboard/components/chart-bar-horizontal";
import { daftarKegiatan } from "@/features/kegiatan/queries";
import { ringkasanStatusJabatan } from "@/features/kegiatan/service";
import { tugasAsesor } from "@/features/penilaian/queries";

const LABEL_STATUS_TUGAS = { belum: "Belum Dikerjakan", draft: "Draf", selesai: "Selesai" } as const;
const VARIAN_STATUS_TUGAS = { belum: "outline", draft: "secondary", selesai: "default" } as const;

export default async function DashboardPage() {
  const sesi = await sesiAktifView();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
      </div>

      {sesi.role === "asesor" && sesi.id ? <DashboardAsesor asesorId={sesi.id} /> : <DashboardAdminPimpinan />}
    </div>
  );
}

const WARNA_REKOMENDASI: Record<string, string> = {
  MEMENUHI_SYARAT: "#059669",
  MASIH_MEMENUHI_SYARAT: "#eab308",
  KURANG_MEMENUHI_SYARAT: "var(--destructive)",
};

async function DashboardAdminPimpinan() {
  const [stat, kegiatan, statusJabatan, rekomendasi] = await Promise.all([
    statistikAdmin(),
    daftarKegiatan(),
    distribusiStatusJabatan(),
    distribusiRekomendasi(),
  ]);
  const terbaru = kegiatan.slice(0, 5);

  const kartu = [
    { label: "Total Kegiatan", nilai: stat.totalKegiatan },
    { label: "Total Peserta", nilai: stat.totalPeserta },
    { label: "Target Jabatan Berjalan", nilai: stat.jabatanBerjalan },
    { label: "Pengguna Aktif", nilai: stat.totalPengguna },
  ];

  const dataStatus: BarDatum[] = statusJabatan.map((s) => ({ label: s.label, jumlah: s.jumlah }));
  const dataRekomendasi: BarDatum[] = rekomendasi.map((r) => ({
    label: r.label,
    jumlah: r.jumlah,
    warna: WARNA_REKOMENDASI[r.rekomendasi],
  }));
  const adaJabatan = dataStatus.some((d) => d.jumlah > 0);
  const adaHasilFinal = dataRekomendasi.some((d) => d.jumlah > 0);

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kartu.map((s) => (
          <Card key={s.label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{s.label}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{s.nilai}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Target Jabatan per Status</CardTitle>
          </CardHeader>
          <CardContent>
            {adaJabatan ? (
              <ChartBarHorizontal data={dataStatus} />
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">Belum ada Target Jabatan.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Distribusi Rekomendasi</CardTitle>
          </CardHeader>
          <CardContent>
            {adaHasilFinal ? (
              <ChartBarHorizontal data={dataRekomendasi} />
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">Belum ada Target Jabatan yang difinalisasi.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Kegiatan Terbaru</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {terbaru.length === 0 ? (
            <TableEmptyState icon={ClipboardList}>Belum ada kegiatan asesmen.</TableEmptyState>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Judul</TableHead>
                  <TableHead>Peserta</TableHead>
                  <TableHead className="pr-6">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {terbaru.map((k) => (
                  <TableRow key={k.id}>
                    <TableCell className="pl-6">
                      <Link href={`/kegiatan/${k.id}`} className="font-medium hover:underline">
                        {k.judul}
                      </Link>
                    </TableCell>
                    <TableCell>{k.jabatan.reduce((total, j) => total + j._count.peserta, 0)}</TableCell>
                    <TableCell className="pr-6 text-muted-foreground">{ringkasanStatusJabatan(k.jabatan)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </>
  );
}

async function DashboardAsesor({ asesorId }: { asesorId: string }) {
  const tugas = await tugasAsesor(asesorId);
  const belum = tugas.filter((t) => t.statusPengerjaan === "belum").length;
  const draft = tugas.filter((t) => t.statusPengerjaan === "draft").length;
  const selesai = tugas.filter((t) => t.statusPengerjaan === "selesai").length;

  const kartu = [
    { label: "Total Tugas", nilai: tugas.length },
    { label: "Belum Dikerjakan", nilai: belum },
    { label: "Draf", nilai: draft },
    { label: "Selesai", nilai: selesai },
  ];

  const belumSelesai = tugas.filter((t) => t.statusPengerjaan !== "selesai").slice(0, 5);

  const dataStatusTugas: BarDatum[] = [
    { label: "Belum Dikerjakan", jumlah: belum, warna: "var(--muted-foreground)" },
    { label: "Draf", jumlah: draft, warna: "var(--chart-2)" },
    { label: "Selesai", jumlah: selesai, warna: "var(--primary)" },
  ];

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kartu.map((s) => (
          <Card key={s.label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{s.label}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{s.nilai}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {tugas.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Progres Tugas</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartBarHorizontal data={dataStatusTugas} />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Tugas Perlu Dikerjakan</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {belumSelesai.length === 0 ? (
            <TableEmptyState icon={CheckCircle2}>Semua tugas sudah selesai.</TableEmptyState>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Peserta</TableHead>
                  <TableHead>Metode</TableHead>
                  <TableHead className="pr-6">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {belumSelesai.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="pl-6">
                      <Link href={`/penilaian/${t.id}`} className="font-medium hover:underline">
                        {t.kegiatanPeserta.peserta.nama}
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{t.metode.nama}</TableCell>
                    <TableCell className="pr-6">
                      <Badge variant={VARIAN_STATUS_TUGAS[t.statusPengerjaan]}>
                        {LABEL_STATUS_TUGAS[t.statusPengerjaan]}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </>
  );
}
