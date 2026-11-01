import { notFound } from "next/navigation";
import { kegiatanJabatanById } from "@/features/kegiatan-jabatan/queries";
import { BadgeStatusKegiatan } from "@/features/kegiatan/components/badge-status-kegiatan";
import { TombolMajukanStatus } from "@/features/kegiatan-jabatan/components/tombol-majukan-status";
import { SubnavJabatan } from "@/features/kegiatan-jabatan/components/subnav-jabatan";
import { Breadcrumb } from "@/components/shared/breadcrumb";

// Layout bersama utk Ringkasan/Nilai Indikator/Plotting/SJT/Rekap SATU Target
// Jabatan — tombol kembali, judul+status, dan tab navigasi. Setiap Target
// Jabatan berjalan lewat tahapannya sendiri (docs/KONSEP-APLIKASI.md 1.6).
export default async function DetailJabatanLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string; jabatanId: string }>;
}) {
  const { id, jabatanId } = await params;
  const jabatan = await kegiatanJabatanById(jabatanId);
  if (!jabatan || jabatan.kegiatanId !== id) notFound();

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumb
        items={[
          { label: "Kegiatan Asesmen", href: "/kegiatan" },
          { label: jabatan.kegiatan.judul, href: `/kegiatan/${id}` },
          { label: jabatan.namaJabatan },
        ]}
      />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">{jabatan.namaJabatan}</h1>
            <BadgeStatusKegiatan status={jabatan.status} />
          </div>
        </div>
        <TombolMajukanStatus kegiatanId={id} kegiatanJabatanId={jabatan.id} status={jabatan.status} />
      </div>

      <SubnavJabatan kegiatanId={id} kegiatanJabatanId={jabatan.id} />

      {children}
    </div>
  );
}
