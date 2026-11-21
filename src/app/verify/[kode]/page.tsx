import { CheckCircle2, XCircle } from "lucide-react";
import { verifikasiByKode } from "@/features/dokumen/queries";

const FORMAT_WAKTU = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

export default async function VerifikasiDokumenPage({ params }: { params: Promise<{ kode: string }> }) {
  const { kode } = await params;
  const hasil = await verifikasiByKode(kode);

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <div className="w-full max-w-md rounded-xl border bg-card p-8 text-card-foreground shadow-sm">
        {hasil ? (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2 text-primary">
              <CheckCircle2 className="size-6" />
              <span className="text-lg font-semibold">Dokumen Sah &amp; Terverifikasi</span>
            </div>
            <div className="grid grid-cols-3 gap-y-2 text-sm">
              <span className="col-span-1 text-muted-foreground">Dokumen</span>
              <span className="col-span-2">{hasil.dokumen.namaFile}</span>
              <span className="col-span-1 text-muted-foreground">Kegiatan</span>
              <span className="col-span-2">
                {hasil.dokumen.kegiatanJabatan
                  ? `${hasil.dokumen.kegiatanJabatan.kegiatan.judul} — ${hasil.dokumen.kegiatanJabatan.namaJabatan}`
                  : "-"}
              </span>
              <span className="col-span-1 text-muted-foreground">Ditandatangani oleh</span>
              <span className="col-span-2">{hasil.ditandatanganiOleh.nama}</span>
              <span className="col-span-1 text-muted-foreground">Waktu</span>
              <span className="col-span-2">{FORMAT_WAKTU.format(hasil.signedAt)}</span>
              <span className="col-span-1 text-muted-foreground">Kode</span>
              <span className="col-span-2 font-mono text-xs">{hasil.kodeVerifikasi}</span>
            </div>
            <p className="mt-2 rounded-md bg-muted p-3 font-mono text-[10px] break-all text-muted-foreground">
              SHA-256: {hasil.signedSha256}
            </p>
            <p className="text-xs text-muted-foreground">
              Hash di atas adalah sidik jari digital file resmi — dokumen apa pun dengan hash berbeda BUKAN versi
              asli yang ditandatangani.
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 text-center">
            <XCircle className="size-10 text-destructive" />
            <p className="font-semibold">Kode Verifikasi Tidak Ditemukan</p>
            <p className="text-sm text-muted-foreground">
              Dokumen dengan kode ini tidak terdaftar. Pastikan tautan/QR yang dipindai berasal dari dokumen resmi
              Penilaian Kompetensi.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
