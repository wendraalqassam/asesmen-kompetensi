"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Checkbox } from "@/components/ui/checkbox";
import { simpanKompetensiSimulasiAction } from "@/features/kegiatan-jabatan/actions";

interface Props {
  kegiatanId: string;
  kegiatanJabatanId: string;
  /** nonaktif = sudah dinonaktifkan di Master Data tapi masih terpilih di Target Jabatan ini (lihat kolom terpilihAwal). */
  kompetensiSemua: { id: number; nama: string; kode: string; nonaktif?: boolean }[];
  terpilihAwal: number[];
  /** Dikunci sejak status "berlangsung" — lihat features/kegiatan/service.ts pengaturanTerkunci. */
  terkunci: boolean;
}

const DEBOUNCE_MS = 600;

/**
 * Editor kompetensi yang dipakai simulasi satu Target Jabatan — subset dari
 * katalog master, tak selalu semua. Auto-save: tiap centang langsung
 * tersimpan (di-debounce {@link DEBOUNCE_MS} spy klik beruntun jadi satu
 * request). Kalau gagal (mis. coba lepas kompetensi terakhir — minimal 1
 * wajib dipilih), halaman di-refresh supaya centang kembali ke state DB
 * sesungguhnya (rollback).
 */
export function FormKompetensiSimulasi({
  kegiatanId,
  kegiatanJabatanId,
  kompetensiSemua,
  terpilihAwal,
  terkunci,
}: Props) {
  const [terpilih, setTerpilih] = useState<Set<number>>(new Set(terpilihAwal));
  const [status, setStatus] = useState<"idle" | "menyimpan" | "tersimpan" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const router = useRouter();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  function simpan(terpilihTerbaru: Set<number>) {
    setStatus("menyimpan");
    setError(null);
    startTransition(async () => {
      const hasil = await simpanKompetensiSimulasiAction(kegiatanId, kegiatanJabatanId, [...terpilihTerbaru]);
      if (!hasil.ok) {
        setStatus("error");
        setError(hasil.error);
        router.refresh(); // rollback tampilan ke state DB sesungguhnya
        return;
      }
      setStatus("tersimpan");
    });
  }

  function toggle(id: number, dicentang: boolean) {
    setTerpilih((prev) => {
      const next = new Set(prev);
      if (dicentang) next.add(id);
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
          Terkunci — Target Jabatan ini sudah mulai berlangsung, Kompetensi Simulasi tidak bisa diubah lagi.
        </p>
      )}
      <div className="flex flex-col gap-2">
        {kompetensiSemua.map((k) => (
          <label key={k.id} className="flex items-center gap-2 text-sm">
            <Checkbox checked={terpilih.has(k.id)} onCheckedChange={(v) => toggle(k.id, v === true)} disabled={terkunci} />
            <span>
              {k.nama} <span className="text-muted-foreground">({k.kode})</span>
            </span>
            {k.nonaktif && <span className="text-xs text-muted-foreground">(nonaktif)</span>}
          </label>
        ))}
      </div>
      <div className="flex items-center justify-between gap-2 border-t pt-3 text-xs">
        <span className="text-muted-foreground">
          {terpilih.size} dari {kompetensiSemua.length} dipilih
        </span>
        {status === "menyimpan" && <span className="text-muted-foreground">Menyimpan...</span>}
        {status === "tersimpan" && <span className="text-muted-foreground">Tersimpan otomatis</span>}
        {status === "error" && <span className="text-destructive">{error}</span>}
      </div>
    </div>
  );
}
