"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { TableCell, TableRow } from "@/components/ui/table";
import type { KategoriKompetensi } from "@/generated/prisma/client";
import { ubahStatusKompetensiAction } from "@/features/master/actions";
import { BadgeKategoriKompetensi } from "@/features/master/components/badge-kategori-kompetensi";

interface Props {
  id: number;
  kode: string;
  nama: string;
  kategori: KategoriKompetensi;
  aktif: boolean;
}

/** Baris kompetensi master — badge status bisa diklik utk aktif/nonaktifkan (bukan hapus permanen). */
export function BarisKompetensi({ id, kode, nama, kategori, aktif }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function toggle() {
    setError(null);
    startTransition(async () => {
      const hasil = await ubahStatusKompetensiAction(id, !aktif);
      if (!hasil.ok) {
        setError(hasil.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <TableRow>
      <TableCell className="pl-6 font-mono text-muted-foreground">{kode}</TableCell>
      <TableCell className="font-medium">{nama}</TableCell>
      <TableCell>
        <BadgeKategoriKompetensi kategori={kategori} />
      </TableCell>
      <TableCell className="pr-6 text-right">
        <Badge
          variant={aktif ? "secondary" : "outline"}
          className={pending ? undefined : "cursor-pointer"}
          onClick={toggle}
        >
          {aktif ? "Aktif" : "Nonaktif"}
        </Badge>
        {error && <p className="text-xs text-destructive">{error}</p>}
      </TableCell>
    </TableRow>
  );
}
