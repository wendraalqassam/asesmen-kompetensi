import { notFound } from "next/navigation";
import { sesiAktifView } from "@/features/auth/peran-aktif";
import { tugasAsesorKegiatan } from "@/features/penilaian/queries";
import { DaftarPesertaKegiatanView } from "@/features/penilaian/components/daftar-peserta-kegiatan-view";

export default async function PenilaianKegiatanPage({
  params,
}: {
  params: Promise<{ kegiatanId: string }>;
}) {
  const { kegiatanId } = await params;
  const sesi = await sesiAktifView();

  const data = await tugasAsesorKegiatan(sesi.id, kegiatanId, sesi.role);
  if (!data) notFound();

  return (
    <DaftarPesertaKegiatanView
      kegiatan={data.kegiatan}
      daftarJabatan={data.daftarJabatan}
      daftarMetode={data.daftarMetode}
      peserta={data.peserta}
    />
  );
}

