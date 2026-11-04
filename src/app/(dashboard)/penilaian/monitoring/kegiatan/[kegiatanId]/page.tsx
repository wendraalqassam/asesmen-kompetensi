import { notFound } from "next/navigation";
import { sesiAktifView } from "@/features/auth/peran-aktif";
import { daftarKegiatanAsesor, monitoringInputAsesorKegiatan } from "@/features/penilaian/queries";
import { MonitoringAsesorView } from "@/features/penilaian/components/monitoring-asesor-view";

export default async function MonitoringPenilaianKegiatanPage({
  params,
}: {
  params: Promise<{ kegiatanId: string }>;
}) {
  const { kegiatanId } = await params;
  const sesi = await sesiAktifView();

  const [data, daftar] = await Promise.all([
    monitoringInputAsesorKegiatan(kegiatanId),
    sesi.id ? daftarKegiatanAsesor(sesi.id, sesi.role) : Promise.resolve([]),
  ]);

  if (!data) notFound();

  return <MonitoringAsesorView data={data} adaBanyakKegiatan={daftar.length > 1} />;
}
