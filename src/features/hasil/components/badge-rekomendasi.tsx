import { Badge } from "@/components/ui/badge";
import { LABEL_REKOMENDASI, type Rekomendasi } from "@/features/skoring/hitung";

export function BadgeRekomendasi({ rekomendasi }: { rekomendasi: Rekomendasi | null }) {
  if (!rekomendasi) return <Badge variant="outline">Belum Lengkap</Badge>;

  if (rekomendasi === "MEMENUHI_SYARAT") {
    return (
      <Badge
        className="border-transparent font-medium shadow-none hover:opacity-90 bg-emerald-600 text-white"
        style={{ backgroundColor: "#059669", color: "#ffffff" }}
      >
        {LABEL_REKOMENDASI[rekomendasi]}
      </Badge>
    );
  }

  if (rekomendasi === "MASIH_MEMENUHI_SYARAT") {
    return (
      <Badge
        className="font-semibold shadow-none border hover:opacity-90 bg-yellow-400 text-yellow-950 border-yellow-500/40"
        style={{
          backgroundColor: "#facc15",
          color: "#451a03",
          borderColor: "#eab308",
        }}
      >
        {LABEL_REKOMENDASI[rekomendasi]}
      </Badge>
    );
  }

  return <Badge variant="destructive">{LABEL_REKOMENDASI[rekomendasi]}</Badge>;
}

