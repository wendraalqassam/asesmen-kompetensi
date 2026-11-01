import { Badge } from "@/components/ui/badge";
import type { KategoriKompetensi } from "@/generated/prisma/client";

export const LABEL_KATEGORI_KOMPETENSI: Record<KategoriKompetensi, string> = {
  manajerial: "Manajerial",
  sosial_kultural: "Sosial Kultural",
  teknis: "Teknis",
};

export function BadgeKategoriKompetensi({ kategori }: { kategori: KategoriKompetensi }) {
  return <Badge variant="outline">{LABEL_KATEGORI_KOMPETENSI[kategori]}</Badge>;
}
