"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { simpanSkalaNilaiDefaultAction } from "@/features/master/actions";

interface BarisOpsi {
  id?: string;
  skor: string;
  urutan: number;
}

interface Props {
  namaAwal: string;
  opsiAwal: { id: string; label: string; skor: number; urutan: number }[];
}

function keBarisOpsi(opsi: { id?: string; skor: number; urutan: number }[]): BarisOpsi[] {
  return opsi.map((o) => ({ id: o.id, skor: o.skor.toString(), urutan: o.urutan }));
}

/**
 * Editor template Skala Nilai default — titik awal saat Target Jabatan baru
 * dibuat (disalin & diterapkan ke semua kompetensinya). Tidak ada pemetaan
 * kompetensi di sini (beda dgn Skala Nilai per Target Jabatan) karena
 * kompetensi suatu Target Jabatan belum tentu ada saat default ini dibuat.
 *
 * Habis disimpan, tampilan beralih ke mode "lihat" (daftar nilai sbg label)
 * supaya kelihatan jelas kalau sudah tersimpan — bukan diam-diam tetap di
 * form edit tanpa konfirmasi. Tombol "Edit" membuka kembali form-nya.
 */
export function FormSkalaNilaiDefault({ namaAwal, opsiAwal }: Props) {
  const [tersimpan, setTersimpan] = useState({ nama: namaAwal, opsi: keBarisOpsi(opsiAwal) });
  const [mode, setMode] = useState<"lihat" | "edit">(opsiAwal.length > 0 ? "lihat" : "edit");
  const [nama, setNama] = useState(namaAwal);
  const [opsi, setOpsi] = useState<BarisOpsi[]>(keBarisOpsi(opsiAwal));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function ubahOpsi(idx: number, skor: string) {
    setOpsi((b) => b.map((row, i) => (i === idx ? { ...row, skor } : row)));
  }

  function tambahOpsi() {
    setOpsi((b) => [...b, { skor: "0", urutan: b.length > 0 ? Math.max(...b.map((r) => r.urutan)) + 1 : 1 }]);
  }

  function hapusOpsi(idx: number) {
    setOpsi((b) => b.filter((_, i) => i !== idx));
  }

  function mulaiEdit() {
    setError(null);
    setNama(tersimpan.nama);
    setOpsi(tersimpan.opsi);
    setMode("edit");
  }

  function batal() {
    setError(null);
    setNama(tersimpan.nama);
    setOpsi(tersimpan.opsi);
    setMode("lihat");
  }

  function simpan() {
    setError(null);
    startTransition(async () => {
      // Tidak ada input label kriteria terpisah — nilai skor dipakai juga
      // sbg label (yang tampil ke asesor), sesuai permintaan admin: langsung
      // angka saja, tanpa perlu isi deskripsi kriteria.
      const input = {
        nama,
        opsi: opsi.map((o) => ({ id: o.id, label: o.skor, skor: Number(o.skor), urutan: o.urutan })),
      };
      const hasil = await simpanSkalaNilaiDefaultAction(input);
      if (!hasil.ok) {
        setError(hasil.error);
        return;
      }
      setTersimpan({ nama, opsi });
      setMode("lihat");
      router.refresh();
    });
  }

  if (mode === "lihat") {
    return (
      <div className="flex flex-col gap-3">
        <div>
          <p className="text-sm font-medium">{tersimpan.nama}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {[...tersimpan.opsi]
              .sort((a, b) => a.urutan - b.urutan)
              .map((o, i) => (
                <Badge key={o.id ?? i} variant="secondary">
                  {o.skor}
                </Badge>
              ))}
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={mulaiEdit} className="self-start">
          <Pencil className="size-4" /> Edit Skala Nilai Default
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="nama-skala-default">Nama Skala Nilai</Label>
        <Input
          id="nama-skala-default"
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          placeholder="mis. Skala Standar 4-Poin"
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
            />
            <Button variant="ghost" size="icon" type="button" onClick={() => hapusOpsi(idx)}>
              <Trash2 className="size-4 text-destructive" />
            </Button>
          </div>
        ))}
        <Button variant="outline" size="sm" type="button" onClick={tambahOpsi} className="self-start">
          <Plus className="size-4" /> Tambah Nilai
        </Button>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex items-center gap-2">
        <Button onClick={simpan} disabled={pending}>
          {pending ? "Menyimpan..." : "Simpan Skala Nilai Default"}
        </Button>
        {tersimpan.opsi.length > 0 && (
          <Button variant="outline" onClick={batal} disabled={pending}>
            Batal
          </Button>
        )}
      </div>
    </div>
  );
}
