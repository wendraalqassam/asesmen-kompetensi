import { KATALOG_TEMA } from "@/features/tampilan/katalog";
import { bacaTampilan } from "@/features/tampilan/tema-aktif";
import { PemilihTema } from "@/features/tampilan/components/pemilih-tema";

export default async function PengaturanTemaPage() {
  const { tema, semuaKustom } = await bacaTampilan();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Pengaturan Tampilan</h1>
      </div>
      <PemilihTema katalog={KATALOG_TEMA} temaAktif={tema} kustomPerTema={semuaKustom} />
    </div>
  );
}
