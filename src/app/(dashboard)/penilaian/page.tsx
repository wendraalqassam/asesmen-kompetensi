import Link from "next/link";
import { ArrowRight, Calendar, ClipboardCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TableEmptyState } from "@/components/shared/table-empty-state";
import { sesiAktifView } from "@/features/auth/peran-aktif";
import { daftarKegiatanAsesor, tugasAsesorKegiatan } from "@/features/penilaian/queries";
import { DaftarPesertaKegiatanView } from "@/features/penilaian/components/daftar-peserta-kegiatan-view";

export default async function PenilaianPage() {
  const sesi = await sesiAktifView();
  const daftar = sesi.id ? await daftarKegiatanAsesor(sesi.id, sesi.role) : [];

  // Jika cuma ada 1 kegiatan, langsung tampilkan daftar peserta kegiatan tersebut tanpa redirect
  if (daftar.length === 1 && sesi.id) {
    const data = await tugasAsesorKegiatan(sesi.id, daftar[0].id, sesi.role);
    if (data) {
      return (
        <DaftarPesertaKegiatanView
          kegiatan={data.kegiatan}
          daftarJabatan={data.daftarJabatan}
          daftarMetode={data.daftarMetode}
          peserta={data.peserta}
        />
      );
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Penilaian Saya</h1>
      </div>

      {daftar.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <TableEmptyState icon={ClipboardCheck}>
              {sesi.role === "asesor"
                ? "Belum ada tugas penilaian yang ditetapkan untuk Anda."
                : "Akun ini bukan akun asesor sehingga tidak memiliki tugas penilaian pribadi. Untuk menjajal alur ini, tetapkan sebuah akun asesor dari halaman Plotting kegiatan, lalu masuk dengan akun tersebut."}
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
                  {k.totalTugas > 0 ? `${k.totalTugas} penugasan peserta` : "Kegiatan Asesmen"}
                </span>
                <Button asChild size="sm">
                  <Link href={`/penilaian/kegiatan/${k.id}`} className="gap-1.5">
                    Buka Peserta <ArrowRight className="size-3.5" />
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
