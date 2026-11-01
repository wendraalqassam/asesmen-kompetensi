import type { LucideIcon } from "lucide-react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface Props {
  judul: string;
  deskripsi: string;
  icon: LucideIcon;
  /** Label peran pemilik modul ini, mis. "Asesor" — ditampilkan di kartu. */
  peran: string;
}

/** Kerangka halaman untuk rute yang sudah dinavigasi tapi modulnya belum dibangun. */
export function HalamanSegera({ judul, deskripsi, icon: Icon, peran }: Props) {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{judul}</h1>
        <p className="text-sm text-muted-foreground">{deskripsi}</p>
      </div>
      <Card className="border-dashed">
        <CardHeader>
          <Icon className="size-8 text-muted-foreground" />
          <CardTitle className="mt-2">Modul {peran} — segera hadir</CardTitle>
          <CardDescription>
            Ini kerangka navigasi. Alur kerja lengkap untuk peran {peran} dibangun pada
            tahap pengembangan berikutnya.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
