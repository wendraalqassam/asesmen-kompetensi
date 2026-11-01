import { redirect } from "next/navigation";
import { sesiAktifView } from "@/features/auth/peran-aktif";
import { daftarKamusKompetensi } from "@/features/kamus-kompetensi/queries";
import { KamusKompetensiView } from "@/features/kamus-kompetensi/components/kamus-kompetensi-view";

export default async function KamusKompetensiPage() {
  const sesi = await sesiAktifView();
  if (!sesi.id) {
    redirect("/login?dari=/kamus-kompetensi");
  }
  const isAdmin = sesi.role === "admin" || sesi.role === "super_admin";
  const dataKompetensi = await daftarKamusKompetensi();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Kamus Kompetensi</h1>
      </div>

      <KamusKompetensiView daftarKompetensi={dataKompetensi} isAdmin={isAdmin} />
    </div>
  );
}

