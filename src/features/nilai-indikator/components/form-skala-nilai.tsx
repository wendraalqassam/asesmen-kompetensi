"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { hapusSkalaNilaiAction, simpanSkalaNilaiAction } from "@/features/nilai-indikator/actions";

interface BarisOpsi {
  id?: string;
  skor: string;
  urutan: number;
}

interface Props {
  kegiatanId: string;
  kegiatanJabatanId: string;
  /** null = mode buat baru */
  skalaNilaiId: string | null;
  namaAwal: string;
  /** id kosong = baris belum ada di DB (mis. prefill dari template Skala Nilai Default), akan dibuat baru saat disimpan. */
  opsiAwal: { id?: string; label?: string; skor: number; urutan: number }[];
  kompetensiSemua: { id: number; nama: string }[];
  kompetensiTerpilihAwal: number[];
  /** Kompetensi yang saat ini dipetakan ke skala LAIN (bukan skala ini) — utk hint di checkbox. */
  pemetaanLain: { kompetensiId: number; skalaNilaiNama: string }[];
  /** Dikunci sejak status "berlangsung" — lihat features/kegiatan/service.ts pengaturanTerkunci. */
  terkunci: boolean;
}

export function FormSkalaNilai({
  kegiatanId,
  kegiatanJabatanId,
  skalaNilaiId,
  namaAwal,
  opsiAwal,
  kompetensiSemua,
  kompetensiTerpilihAwal,
  pemetaanLain,
  terkunci,
}: Props) {
  const [nama, setNama] = useState(namaAwal);
  const [opsi, setOpsi] = useState<BarisOpsi[]>(
    opsiAwal.map((o) => ({ id: o.id, skor: o.skor.toString(), urutan: o.urutan })),
  );
  const [kompetensiTerpilih, setKompetensiTerpilih] = useState<Set<number>>(new Set(kompetensiTerpilihAwal));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [hapusPending, startHapusTransition] = useTransition();
  const [dialogHapusTerbuka, setDialogHapusTerbuka] = useState(false);
  const router = useRouter();

  const modeBaru = skalaNilaiId === null;
  const petaLain = new Map(pemetaanLain.map((p) => [p.kompetensiId, p.skalaNilaiNama]));

  function ubahOpsi(idx: number, skor: string) {
    setOpsi((b) => b.map((row, i) => (i === idx ? { ...row, skor } : row)));
  }

  function tambahOpsi() {
    setOpsi((b) => [...b, { skor: "0", urutan: b.length > 0 ? Math.max(...b.map((r) => r.urutan)) + 1 : 1 }]);
  }

  function hapusOpsi(idx: number) {
    setOpsi((b) => b.filter((_, i) => i !== idx));
  }

  function toggleKompetensi(id: number, dicentang: boolean) {
    setKompetensiTerpilih((prev) => {
      const next = new Set(prev);
      if (dicentang) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function simpan() {
    setError(null);
    startTransition(async () => {
      // Tidak ada input label kriteria terpisah — nilai skor dipakai juga sbg
      // label (yang tampil ke asesor), sesuai permintaan admin: langsung
      // angka saja, tanpa perlu isi deskripsi kriteria.
      const input = {
        nama,
        opsi: opsi.map((o) => ({ id: o.id, label: o.skor, skor: Number(o.skor), urutan: o.urutan })),
        kompetensiIds: [...kompetensiTerpilih],
      };
      const hasil = await simpanSkalaNilaiAction(kegiatanId, kegiatanJabatanId, skalaNilaiId, input);
      if (!hasil.ok) {
        setError(hasil.error);
        return;
      }
      router.push(`/kegiatan/${kegiatanId}/jabatan/${kegiatanJabatanId}/nilai-indikator`);
    });
  }

  function hapus() {
    if (!skalaNilaiId) return;
    startHapusTransition(async () => {
      const hasil = await hapusSkalaNilaiAction(kegiatanId, kegiatanJabatanId, skalaNilaiId);
      if (!hasil.ok) {
        setError(hasil.error);
        setDialogHapusTerbuka(false);
        return;
      }
      router.push(`/kegiatan/${kegiatanId}/jabatan/${kegiatanJabatanId}/nilai-indikator`);
    });
  }

  return (
    <div className="flex flex-col gap-6">
      {terkunci && (
        <p className="text-sm text-muted-foreground">
          Terkunci — Target Jabatan ini sudah mulai berlangsung, Skor Kompetensi tidak bisa diubah lagi.
        </p>
      )}
      <div className="flex flex-col gap-2">
        <Label htmlFor="nama-skala">Nama Skala Nilai</Label>
        <Input
          id="nama-skala"
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          placeholder="mis. Skala Standar 3-Poin"
          disabled={terkunci}
        />
      </div>

      <div className="flex flex-col gap-3">
        <Label>Nilai</Label>
        {opsi.map((row, idx) => (
          <div key={row.id ?? `baru-${idx}`} className="flex items-center gap-2">
            <Input
              type="number"
              min={0}
              max={5}
              step={0.25}
              value={row.skor}
              onChange={(e) => ubahOpsi(idx, e.target.value)}
              className="w-24"
              disabled={terkunci}
            />
            <Button variant="ghost" size="icon" type="button" onClick={() => hapusOpsi(idx)} disabled={terkunci}>
              <Trash2 className="size-4 text-destructive" />
            </Button>
          </div>
        ))}
        {!terkunci && (
          <Button variant="outline" size="sm" type="button" onClick={tambahOpsi} className="self-start">
            <Plus className="size-4" /> Tambah Nilai
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <Label>Terapkan ke Kompetensi</Label>
        <div className="grid gap-2 sm:grid-cols-2">
          {kompetensiSemua.map((k) => {
            const dipakaiSkalaLain = petaLain.get(k.id);
            // Mode buat baru: kompetensi yang sudah punya Skala Nilai lain
            // tidak boleh dicentang di sini (cegah "mencuri" diam-diam) —
            // admin harus lepas dulu dari skala asalnya. Mode edit: tetap
            // boleh, akan otomatis dipindah ke skala ini (lihat service.ts).
            const takBolehDicentang = modeBaru && Boolean(dipakaiSkalaLain);
            return (
              <label key={k.id} className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={kompetensiTerpilih.has(k.id)}
                  onCheckedChange={(v) => toggleKompetensi(k.id, v === true)}
                  disabled={terkunci || takBolehDicentang}
                />
                <span>
                  {k.nama}
                  {dipakaiSkalaLain && (
                    <span className="ml-1 text-xs text-muted-foreground">
                      ({takBolehDicentang ? "sudah dipakai" : "saat ini"}: {dipakaiSkalaLain})
                    </span>
                  )}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {!terkunci && (
        <div className="flex items-center gap-2">
          <Button onClick={simpan} disabled={pending}>
            {pending ? "Menyimpan..." : "Simpan Skala Nilai"}
          </Button>

          {skalaNilaiId && (
            <Dialog open={dialogHapusTerbuka} onOpenChange={setDialogHapusTerbuka}>
              <DialogTrigger asChild>
                <Button variant="outline" className="text-destructive">
                  Hapus Skala Nilai
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Hapus Skala Nilai?</DialogTitle>
                  <DialogDescription>
                    Kompetensi yang memakai skala ini akan kehilangan opsi nilai sampai dipetakan ulang ke skala
                    lain. Ditolak bila skala ini sudah dipakai pada penilaian yang tersimpan.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button variant="destructive" onClick={hapus} disabled={hapusPending}>
                    {hapusPending ? "Menghapus..." : "Ya, Hapus"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </div>
      )}
    </div>
  );
}
