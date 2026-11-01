import { notFound } from "next/navigation";
import { sesiAktifView } from "@/features/auth/peran-aktif";
import { detailPenilaianPeserta } from "@/features/penilaian/queries";
import { FormPenilaianPesertaTabs } from "@/features/penilaian/components/form-penilaian-peserta-tabs";

export default async function PenilaianPesertaPage({
  params,
  searchParams,
}: {
  params: Promise<{ kegiatanPesertaId: string }>;
  searchParams: Promise<{ metode?: string }>;
}) {
  const { kegiatanPesertaId } = await params;
  const { metode } = await searchParams;
  const sesi = await sesiAktifView();

  const data = await detailPenilaianPeserta(kegiatanPesertaId, sesi.id, sesi.role);
  if (!data) notFound();

  return (
    <FormPenilaianPesertaTabs
      kegiatanPeserta={data.kegiatanPeserta}
      metodeList={data.metodeList}
      bisaInput={data.bisaInput}
      metodeAwalId={metode ? Number(metode) : undefined}
    />
  );
}

