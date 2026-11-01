"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { tugaskanAsesorAction } from "@/features/penugasan/actions";

interface Props {
  kegiatanId: string;
  kegiatanJabatanId: string;
  kegiatanPesertaId: string;
  metodeId: number;
  asesorTerpilih: string | null;
  daftarAsesor: { id: string; nama: string }[];
  disabled?: boolean;
}

export function SelectAsesor({
  kegiatanId,
  kegiatanJabatanId,
  kegiatanPesertaId,
  metodeId,
  asesorTerpilih,
  daftarAsesor,
  disabled,
}: Props) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function pilih(asesorId: string) {
    if (disabled) return;
    startTransition(async () => {
      const hasil = await tugaskanAsesorAction({ kegiatanId, kegiatanJabatanId, kegiatanPesertaId, metodeId, asesorId });
      if (hasil.ok) router.refresh();
      else toast.error(hasil.error);
    });
  }

  return (
    <Select
      key={`${kegiatanPesertaId}-${metodeId}-${asesorTerpilih ?? "belum"}`}
      defaultValue={asesorTerpilih ?? undefined}
      onValueChange={pilih}
      disabled={disabled || pending}
    >
      <SelectTrigger className="h-8 w-full text-xs">
        <SelectValue placeholder="Belum ditugaskan" />
      </SelectTrigger>
      <SelectContent>
        {daftarAsesor.map((a) => (
          <SelectItem key={a.id} value={a.id}>
            {a.nama}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
