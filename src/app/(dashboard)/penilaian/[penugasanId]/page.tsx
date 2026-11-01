import { notFound, redirect } from "next/navigation";
import { detailPenugasan } from "@/features/penilaian/queries";

export default async function DetailPenilaianPage({ params }: { params: Promise<{ penugasanId: string }> }) {
  const { penugasanId } = await params;
  const data = await detailPenugasan(penugasanId);
  if (!data) notFound();

  redirect(`/penilaian/peserta/${data.penugasan.kegiatanPesertaId}?metode=${data.penugasan.metodeId}`);
}
