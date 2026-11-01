import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  halaman: number;
  totalHalaman: number;
  /** Bikin href tujuan utk pindah ke halaman tertentu (biasanya lewat ubahQuery). */
  buatHref: (halaman: number) => string;
}

const kelasTombol =
  "inline-flex size-8 items-center justify-center rounded-md border border-border text-sm transition-colors";

/** Navigasi Sebelumnya/Berikutnya + indikator halaman — server-rendered, tanpa JS klien. */
export function PaginationNav({ halaman, totalHalaman, buatHref }: Props) {
  if (totalHalaman <= 1) return null;

  const adaSebelumnya = halaman > 1;
  const adaBerikutnya = halaman < totalHalaman;

  return (
    <div className="flex items-center justify-between gap-4 px-6 py-3">
      <p className="text-xs text-muted-foreground">
        Halaman {halaman} dari {totalHalaman}
      </p>
      <div className="flex items-center gap-1">
        {adaSebelumnya ? (
          <Link href={buatHref(halaman - 1)} className={cn(kelasTombol, "hover:bg-muted")} aria-label="Halaman sebelumnya">
            <ChevronLeft className="size-4" />
          </Link>
        ) : (
          <span className={cn(kelasTombol, "cursor-not-allowed text-muted-foreground/40")}>
            <ChevronLeft className="size-4" />
          </span>
        )}
        {adaBerikutnya ? (
          <Link href={buatHref(halaman + 1)} className={cn(kelasTombol, "hover:bg-muted")} aria-label="Halaman berikutnya">
            <ChevronRight className="size-4" />
          </Link>
        ) : (
          <span className={cn(kelasTombol, "cursor-not-allowed text-muted-foreground/40")}>
            <ChevronRight className="size-4" />
          </span>
        )}
      </div>
    </div>
  );
}
