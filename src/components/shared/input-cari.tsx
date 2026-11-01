"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";

const DEBOUNCE_MS = 400;

/**
 * Kotak pencarian yg mendorong nilainya ke URL (searchParams) setelah jeda
 * ketik — bukan state klien murni, supaya hasil pencarian bisa di-refresh/
 * dibagikan linknya dan konsisten dgn pola paginasi/sort (Server Component +
 * searchParams) di halaman ini. Ganti pencarian otomatis reset "halaman" ke 1.
 */
export function InputCari({ paramNama = "cari", placeholder = "Cari..." }: { paramNama?: string; placeholder?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [nilai, setNilai] = useState(searchParams.get(paramNama) ?? "");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  function ubah(v: string) {
    setNilai(v);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      if (v) params.set(paramNama, v);
      else params.delete(paramNama);
      params.delete("halaman");
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    }, DEBOUNCE_MS);
  }

  return (
    <div className="relative w-full max-w-xs">
      <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input value={nilai} onChange={(e) => ubah(e.target.value)} placeholder={placeholder} className="pl-8" />
    </div>
  );
}
