"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

interface ItemTab {
  href: string;
  label: string;
  /** Titik peringatan kecil di sebelah label — mis. ada validasi yang belum terpenuhi di tab ini. */
  peringatan?: boolean;
}

/** Tab navigasi berbasis rute (bukan client-state) — dipakai layout mana pun
 * yang membagi satu entitas jadi beberapa sub-halaman (Kegiatan, Master Data). */
export function TabNav({ items }: { items: ItemTab[] }) {
  const pathname = usePathname();

  // Pilih href yang cocok PALING SPESIFIK (terpanjang) supaya tab induk (mis.
  // "/master") tidak ikut menyala saat berada di sub-halaman tab lain yang
  // juga diawali path sama (mis. "/master/indikator/3").
  const cocok = items.filter((t) => pathname === t.href || pathname.startsWith(t.href + "/"));
  const hrefAktif = cocok.length > 0 ? cocok.reduce((a, b) => (b.href.length > a.href.length ? b : a)).href : null;

  return (
    <nav className="flex gap-1 overflow-x-auto border-b">
      {items.map((t) => {
        const aktif = t.href === hrefAktif;
        return (
          <Link
            key={t.href}
            href={t.href}
            className={cn(
              "shrink-0 border-b-2 px-3 py-2 text-sm transition-colors",
              aktif
                ? "border-primary font-medium text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
            {t.peringatan && (
              <span
                className="ml-1.5 inline-block size-1.5 rounded-full bg-destructive align-middle"
                title="Ada yang perlu diperbaiki di tab ini"
              />
            )}
          </Link>
        );
      })}
    </nav>
  );
}
