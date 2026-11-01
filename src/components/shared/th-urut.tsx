import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { TableHead } from "@/components/ui/table";
import { cn } from "@/lib/utils";

interface Props {
  field: string;
  label: string;
  urutkanAktif?: string;
  arahAktif?: "asc" | "desc";
  /** Bikin href yg toggle sort ke kolom ini (biasanya lewat ubahQuery). */
  buatHref: (field: string, arah: "asc" | "desc") => string;
  className?: string;
}

/** TableHead yg bisa diklik utk urutkan — panah menunjukkan arah aktif, klik lagi membalik arah. */
export function ThUrut({ field, label, urutkanAktif, arahAktif, buatHref, className }: Props) {
  const aktif = urutkanAktif === field;
  const arahBerikutnya = aktif && arahAktif === "asc" ? "desc" : "asc";
  const Ikon = aktif ? (arahAktif === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;

  return (
    <TableHead className={className}>
      <Link
        href={buatHref(field, arahBerikutnya)}
        className={cn(
          "inline-flex items-center gap-1 hover:text-foreground",
          aktif ? "text-foreground" : "text-muted-foreground",
        )}
      >
        {label}
        <Ikon className="size-3" />
      </Link>
    </TableHead>
  );
}
