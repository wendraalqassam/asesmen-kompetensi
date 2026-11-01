"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { editKegiatanJabatanAction } from "@/features/kegiatan-jabatan/actions";

interface Props {
  kegiatanId: string;
  kegiatanJabatanId: string;
  namaJabatanAwal: string;
  levelStandarAwal: number | null;
  /** Level Standar dikunci sejak status "berlangsung". */
  levelStandarTerkunci: boolean;
  /** Seluruh form pengaturan dikunci pada tahap review atau final. */
  terkunci?: boolean;
}

/** Editor nama jabatan & level standar satu Target Jabatan. */
export function FormPengaturanJabatan({
  kegiatanId,
  kegiatanJabatanId,
  namaJabatanAwal,
  levelStandarAwal,
  terkunci,
}: Props) {
  const [namaJabatan, setNamaJabatan] = useState(namaJabatanAwal);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const berubah = namaJabatan.trim() !== namaJabatanAwal.trim();

  function simpan() {
    if (terkunci) return;
    setError(null);
    const formData = new FormData();
    formData.set("namaJabatan", namaJabatan);
    if (levelStandarAwal !== null) {
      formData.set("levelStandar", `${levelStandarAwal}`);
    }
    startTransition(async () => {
      const hasil = await editKegiatanJabatanAction(kegiatanId, kegiatanJabatanId, formData);
      if (!hasil.ok) {
        setError(hasil.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="namaJabatan">Nama Jabatan</Label>
        <Input
          id="namaJabatan"
          value={namaJabatan}
          onChange={(e) => setNamaJabatan(e.target.value)}
          disabled={terkunci || pending}
        />
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {terkunci ? (
        <p className="text-xs text-muted-foreground">Pengaturan jabatan telah dikunci pada tahap review dan final.</p>
      ) : (
        <Button size="sm" onClick={simpan} disabled={pending || !berubah} className="self-start">
          {pending ? "Menyimpan..." : "Simpan"}
        </Button>
      )}
    </div>
  );
}
