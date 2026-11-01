"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TableCell, TableRow } from "@/components/ui/table";
import { simpanSkorSjtAction } from "@/features/sjt/actions";

interface Props {
  kegiatanId: string;
  kegiatanJabatanId: string;
  kegiatanPesertaId: string;
  noUrut: number | null;
  namaPeserta: string;
  kompetensiIds: number[];
  skorAwal: Record<number, number | undefined>;
  disabled?: boolean;
}

export function BarisSjt({
  kegiatanId,
  kegiatanJabatanId,
  kegiatanPesertaId,
  noUrut,
  namaPeserta,
  kompetensiIds,
  skorAwal,
  disabled,
}: Props) {
  const [skor, setSkor] = useState<Record<number, string>>(
    Object.fromEntries(kompetensiIds.map((id) => [id, skorAwal[id]?.toString() ?? ""])),
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  // Sinkron ulang kalau skorAwal berubah dari luar (mis. setelah import Excel
  // lalu router.refresh()) — dibandingkan isinya (bukan referensi objeknya,
  // yang selalu baru tiap render server) supaya tidak diam-diam menimpa
  // ketikan yang belum disimpan di baris lain saat itu juga ikut re-render.
  // Disesuaikan saat render (bukan useEffect), pola yang sama dipakai di
  // form-pengaturan-jabatan.tsx & kartu-bobot-penilaian.tsx.
  const [skorAwalSebelumnya, setSkorAwalSebelumnya] = useState(skorAwal);
  if (JSON.stringify(skorAwal) !== JSON.stringify(skorAwalSebelumnya)) {
    setSkorAwalSebelumnya(skorAwal);
    setSkor(Object.fromEntries(kompetensiIds.map((id) => [id, skorAwal[id]?.toString() ?? ""])));
  }

  function simpan() {
    setError(null);
    const input = kompetensiIds.map((id) => ({ kompetensiId: id, skor: Number(skor[id]) }));
    if (input.some((i) => Number.isNaN(i.skor))) {
      setError("Semua kolom skor wajib diisi angka 0-5");
      return;
    }
    startTransition(async () => {
      const hasil = await simpanSkorSjtAction(kegiatanId, kegiatanJabatanId, kegiatanPesertaId, input);
      if (!hasil.ok) {
        setError(hasil.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <TableRow>
      <TableCell className="pl-6 text-muted-foreground">{noUrut}</TableCell>
      <TableCell className="font-medium">{namaPeserta}</TableCell>
      {kompetensiIds.map((id) => (
        <TableCell key={id} className="text-center">
          <Input
            type="number"
            min={0}
            max={5}
            step={0.25}
            className="mx-auto h-8 w-20 text-center text-xs"
            value={skor[id]}
            onChange={(e) => setSkor((s) => ({ ...s, [id]: e.target.value }))}
            disabled={disabled || pending}
          />
        </TableCell>
      ))}
      <TableCell className="pr-6">
        <div className="flex flex-col gap-1">
          <Button size="sm" onClick={simpan} disabled={disabled || pending}>
            {pending ? "..." : "Simpan"}
          </Button>
          {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
      </TableCell>
    </TableRow>
  );
}
