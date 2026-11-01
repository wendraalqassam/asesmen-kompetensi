"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Checkbox } from "@/components/ui/checkbox";
import { simpanMetodeAction } from "@/features/kegiatan-jabatan/actions";

interface Props {
  kegiatanId: string;
  kegiatanJabatanId: string;
  metodeSemua: { id: number; nama: string }[];
  terpilihAwal: number[];
  /** Dikunci sejak status "berlangsung" — lihat features/kegiatan/service.ts pengaturanTerkunci. */
  terkunci: boolean;
}

const DEBOUNCE_MS = 600;

/**
 * Pilihan metode yang dipakai Target Jabatan ini — cuma daftar, TIDAK ada
 * input bobot di sini (bobot per sel diatur di card Bobot Penilaian).
 * Metode yang dicentang di sini menentukan kolom apa saja yang muncul di
 * matrix Bobot Penilaian. Auto-save: tiap centang langsung tersimpan
 * (di-debounce {@link DEBOUNCE_MS} spy ketukan beruntun jadi satu request).
 */
export function FormMetode({ kegiatanId, kegiatanJabatanId, metodeSemua, terpilihAwal, terkunci }: Props) {
  const [terpilih, setTerpilih] = useState<Set<number>>(() => new Set(terpilihAwal));
  const [status, setStatus] = useState<"idle" | "menyimpan" | "tersimpan" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const router = useRouter();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  function simpan(next: Set<number>) {
    setStatus("menyimpan");
    setError(null);
    startTransition(async () => {
      const hasil = await simpanMetodeAction(kegiatanId, kegiatanJabatanId, [...next]);
      if (!hasil.ok) {
        setStatus("error");
        setError(hasil.error);
        router.refresh(); // rollback tampilan ke state DB sesungguhnya
        return;
      }
      setStatus("tersimpan");
    });
  }

  function toggle(id: number, aktif: boolean) {
    setTerpilih((prev) => {
      const next = new Set(prev);
      if (aktif) next.add(id);
      else next.delete(id);

      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => simpan(next), DEBOUNCE_MS);

      return next;
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {terkunci && (
        <p className="text-xs text-muted-foreground">
          Terkunci — Target Jabatan ini sudah mulai berlangsung, Metode tidak bisa diubah lagi.
        </p>
      )}
      {metodeSemua.map((m) => (
        <label key={m.id} className="flex items-center gap-3">
          <Checkbox
            checked={terpilih.has(m.id)}
            onCheckedChange={(v) => toggle(m.id, v === true)}
            disabled={terkunci}
          />
          <span className="text-sm">{m.nama}</span>
        </label>
      ))}

      <div className="flex items-center justify-end gap-2 border-t pt-3 text-xs">
        {status === "menyimpan" && <span className="text-muted-foreground">Menyimpan...</span>}
        {status === "tersimpan" && <span className="text-muted-foreground">Tersimpan otomatis</span>}
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
