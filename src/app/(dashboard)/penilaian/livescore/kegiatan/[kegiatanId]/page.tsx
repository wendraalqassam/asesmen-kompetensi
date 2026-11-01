import { notFound } from "next/navigation";
import { sesiAktifView } from "@/features/auth/peran-aktif";
import { daftarKegiatanAsesor, liveScoreKegiatan } from "@/features/penilaian/queries";
import { LiveScoreKegiatanView } from "@/features/penilaian/components/live-score-kegiatan-view";

interface Props {
  params: Promise<{ kegiatanId: string }>;
}

export default async function LiveScoreKegiatanPage({ params }: Props) {
  const { kegiatanId } = await params;
  const sesi = await sesiAktifView();
  const [data, daftar] = await Promise.all([
    liveScoreKegiatan(kegiatanId, sesi.id, sesi.role),
    sesi.id ? daftarKegiatanAsesor(sesi.id, sesi.role) : [],
  ]);

  if (!data) notFound();

  return <LiveScoreKegiatanView data={data} adaBanyakKegiatan={daftar.length > 1} />;
}

