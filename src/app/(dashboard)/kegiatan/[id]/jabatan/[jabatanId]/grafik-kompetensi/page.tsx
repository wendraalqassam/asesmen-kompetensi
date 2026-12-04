import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { kegiatanJabatanById } from "@/features/kegiatan-jabatan/queries";
import { grafikKompetensiJabatan } from "@/features/hasil/queries";
import { GrafikKompetensiView } from "@/features/hasil/components/grafik-kompetensi-view";

export default async function GrafikKompetensiPage({
  params,
}: {
  params: Promise<{ id: string; jabatanId: string }>;
}) {
  const { jabatanId } = await params;
  const jabatan = await kegiatanJabatanById(jabatanId); // di-cache — sudah diambil layout
  if (!jabatan) notFound();

  const pesertaList = await grafikKompetensiJabatan(jabatanId);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-end">
        <Badge variant={jabatan.status === "final" ? "default" : "outline"}>
          {jabatan.status === "final" ? "Hasil Final (snapshot)" : "Hasil Sementara (live)"}
        </Badge>
      </div>

      <GrafikKompetensiView pesertaList={pesertaList} />

      {jabatan.status !== "final" && (
        <p className="text-xs text-muted-foreground">
          Grafik di atas dihitung langsung dari penilaian yang sudah disubmit dan dapat berubah selama Target
          Jabatan berjalan. Nilai menjadi permanen setelah difinalisasi (tahap &quot;Review&quot; →
          &quot;Finalisasi&quot;).
        </p>
      )}
    </div>
  );
}
