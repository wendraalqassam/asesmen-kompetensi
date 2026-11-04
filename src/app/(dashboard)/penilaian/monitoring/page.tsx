import Link from "next/link";
import { ArrowRight, Calendar, ClipboardCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TableEmptyState } from "@/components/shared/table-empty-state";
import { sesiAktifView } from "@/features/auth/peran-aktif";
import { daftarKegiatanAsesor, monitoringInputAsesorKegiatan } from "@/features/penilaian/queries";
import { MonitoringAsesorView } from "@/features/penilaian/components/monitoring-asesor-view";

export default async function MonitoringPenilaianPage() {
  const sesi = await sesiAktifView();
  const daftar = sesi.id ? await daftarKegiatanAsesor(sesi.id, sesi.role) : [];

  // Jika hanya ada 1 kegiatan, langsung tampilkan monitoring kegiatan tersebut
  if (daftar.length === 1) {
    const data = await monitoringInputAsesorKegiatan(daftar[0].id);
    if (data) {
      return <MonitoringAsesorView data={data} adaBanyakKegiatan={false} />;
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Monitoring Input Asesor</h1>
        <p className="text-sm text-muted-foreground">
          Pantau progres penyelesaian penilaian oleh masing-masing asesor per peserta dan metode simulasi.
        </p>
      </div>

      {daftar.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <TableEmptyState icon={ClipboardCheck}>
              Belum ada kegiatan asesmen yang terdaftar di dalam sistem.
            </TableEmptyState>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {daftar.map((k) => (
            <Card key={k.id} className="flex flex-col justify-between hover:border-primary/50 transition-colors">
              <CardHeader>
                <div className="flex items-center gap-2 text-primary text-xs font-medium">
                  <Calendar className="size-4" />
                  <span>Kegiatan Asesmen</span>
                </div>
                <CardTitle className="text-lg leading-snug">{k.judul}</CardTitle>
              </CardHeader>
              <CardContent className="flex items-center justify-between pt-0">
                <span className="text-xs text-muted-foreground">
                  {k.totalTugas > 0 ? `${k.totalTugas} penugasan metode` : "Belum ada penugasan"}
                </span>
                <Button asChild size="sm">
                  <Link href={`/penilaian/monitoring/kegiatan/${k.id}`} className="gap-1.5">
                    Buka Monitoring <ArrowRight className="size-3.5" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
