"use client";

import { Fragment, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { KategoriKompetensi } from "@/generated/prisma/client";
import { totalBobotPerKompetensi } from "@/features/skoring/hitung";
import { LABEL_KATEGORI_KOMPETENSI } from "@/features/master/components/badge-kategori-kompetensi";
import { simpanBobotDefaultAction } from "@/features/master/actions";

interface Props {
  metodeSemua: { id: number; nama: string; kode: string }[];
  /** Kompetensi aktif saja — nonaktif tak ditawarkan sbg pilihan baru. */
  kompetensiSemua: { id: number; nama: string; kategori: KategoriKompetensi }[];
  /** metodeId -> kompetensiId -> bobot, saat ini. */
  awal: Record<number, Record<number, number>>;
}

const URUTAN_KATEGORI: KategoriKompetensi[] = ["manajerial", "sosial_kultural", "teknis"];
const HURUF = "ABCDEFGHIJ";

function buatState(
  metodeSemua: Props["metodeSemua"],
  kompetensiSemua: Props["kompetensiSemua"],
  sumber: Props["awal"],
): Record<number, Record<number, string>> {
  return Object.fromEntries(
    metodeSemua.map((m) => [
      m.id,
      Object.fromEntries(kompetensiSemua.map((k) => [k.id, sumber[m.id]?.[k.id] ? String(sumber[m.id][k.id]) : ""])),
    ]),
  );
}

/**
 * Dialog tunggal "Atur Bobot per Kompetensi" utk seluruh kamus master
 * metode_kompetensi — bentuk & interaksinya sengaja dibuat sama persis
 * dengan card "Bobot Penilaian" di tiap Target Jabatan (lihat
 * kegiatan-jabatan/components/kartu-bobot-penilaian.tsx), cuma bedanya di
 * sini simpannya lewat tombol (dialog/modal), bukan auto-save, dan kolom
 * metode selalu SEMUA metode master (tidak dibatasi metode terpilih, krn
 * tak ada konsep "Target Jabatan" di level master).
 */
export function DialogBobotDefault({ metodeSemua, kompetensiSemua, awal }: Props) {
  const [open, setOpen] = useState(false);
  const [nilai, setNilai] = useState<Record<number, Record<number, string>>>(() =>
    buatState(metodeSemua, kompetensiSemua, awal),
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function bukaTutup(v: boolean) {
    setOpen(v);
    if (v) {
      setNilai(buatState(metodeSemua, kompetensiSemua, awal));
      setError(null);
    }
  }

  function ubah(metodeId: number, kompetensiId: number, bobot: string) {
    setNilai((prev) => ({ ...prev, [metodeId]: { ...prev[metodeId], [kompetensiId]: bobot } }));
  }

  if (metodeSemua.length === 0 || kompetensiSemua.length === 0) return null;

  const totalBobot = totalBobotPerKompetensi(
    kompetensiSemua.map((k) => k.id),
    metodeSemua.flatMap((m) =>
      kompetensiSemua.map((k) => ({ kompetensiId: k.id, bobot: Number(nilai[m.id]?.[k.id]) || 0 })),
    ),
  );

  const totalSemuaNilai = Object.values(totalBobot).reduce((acc, v) => acc + v, 0);
  const semuaNol = totalSemuaNilai === 0;

  const belum100 = kompetensiSemua.filter((k) => (totalBobot[k.id] ?? 0) !== 100);
  // Validasi 100% wajib jika ada bobot yang diisi (> 0).
  // Jika semua sengaja dikosongkan/0, diperbolehkan menyimpan template kosong.
  const adaBobotBelum100 = !semuaNol && belum100.length > 0;

  function kosongkanSemua() {
    setNilai(
      Object.fromEntries(
        metodeSemua.map((m) => [
          m.id,
          Object.fromEntries(kompetensiSemua.map((k) => [k.id, ""])),
        ]),
      ),
    );
    setError(null);
  }

  function simpan() {
    setError(null);
    if (adaBobotBelum100) {
      const rincian = belum100
        .map((k) => `${k.nama} (${totalBobot[k.id] ?? 0}%)`)
        .join(", ");
      const pesan = `Masih ada bobot yang belum 100%: ${rincian}`;
      setError(pesan);
      toast.error("Masih ada bobot yang belum 100%", {
        description: `Terdapat ${belum100.length} kompetensi yang total bobotnya belum tepat 100%.`,
      });
      return;
    }

    const sel = metodeSemua.flatMap((m) =>
      kompetensiSemua
        .map((k) => ({ metodeId: m.id, kompetensiId: k.id, bobot: Number(nilai[m.id]?.[k.id]) || 0 }))
        .filter((s) => s.bobot > 0),
    );
    startTransition(async () => {
      const hasil = await simpanBobotDefaultAction(sel);
      if (!hasil.ok) {
        setError(hasil.error);
        toast.error("Gagal menyimpan bobot", { description: hasil.error });
        return;
      }
      toast.success("Bobot default berhasil disimpan");
      router.refresh();
      setOpen(false);
    });
  }

  const kelompok = URUTAN_KATEGORI.map((kategori) => ({
    kategori,
    kompetensi: kompetensiSemua.filter((k) => k.kategori === kategori),
  })).filter((g) => g.kompetensi.length > 0);

  const jumlahKolom = 2 + metodeSemua.length + 1; // No, Kompetensi, ...metode, Total
  const nomorUrut = new Map<number, number>();
  for (const g of kelompok) {
    for (const k of g.kompetensi) nomorUrut.set(k.id, nomorUrut.size + 1);
  }

  return (
    <Dialog open={open} onOpenChange={bukaTutup}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <SlidersHorizontal className="size-4" /> Atur Bobot per Kompetensi
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Bobot Penilaian Default</DialogTitle>
          <DialogDescription>
            Nilai awal saat Target Jabatan baru dibuat — Target Jabatan yang sudah ada tidak ikut berubah. Kosongkan
            sel yang tidak dicakup metode itu. Kolom Total merah kalau belum pas 100%.
          </DialogDescription>
        </DialogHeader>
        <div className="max-h-[60vh] overflow-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12 pl-6">No.</TableHead>
                <TableHead>Kompetensi</TableHead>
                {metodeSemua.map((m) => (
                  <TableHead key={m.id} className="text-center" title={m.nama}>
                    {m.kode}
                  </TableHead>
                ))}
                <TableHead className="pr-6 text-center">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {kelompok.map((g, i) => (
                <Fragment key={g.kategori}>
                  <TableRow className="bg-muted/40 hover:bg-muted/40">
                    <TableCell colSpan={jumlahKolom} className="pl-6 font-semibold">
                      {HURUF[i]}. {LABEL_KATEGORI_KOMPETENSI[g.kategori].toUpperCase()}
                    </TableCell>
                  </TableRow>
                  {g.kompetensi.map((k) => {
                    const total = totalBobot[k.id] ?? 0;
                    return (
                      <TableRow key={k.id}>
                        <TableCell className="pl-6 text-muted-foreground">{nomorUrut.get(k.id)}</TableCell>
                        <TableCell className="font-medium">{k.nama}</TableCell>
                        {metodeSemua.map((m) => {
                          const nilaiSel = nilai[m.id]?.[k.id] ?? "";
                          return (
                            <TableCell key={m.id} className={cn("p-1 text-center", !nilaiSel && "bg-muted/40")}>
                              <Input
                                type="number"
                                min={0}
                                max={100}
                                step={1}
                                className="mx-auto h-8 w-16 text-center text-xs"
                                placeholder="-"
                                value={nilaiSel}
                                onChange={(e) => ubah(m.id, k.id, e.target.value)}
                              />
                            </TableCell>
                          );
                        })}
                        <TableCell
                          className={cn(
                            "pr-6 text-center font-medium",
                            total !== 100 && (total > 0 || !semuaNol) ? "text-destructive" : "text-muted-foreground",
                          )}
                        >
                          {total}%
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </Fragment>
              ))}
            </TableBody>
          </Table>
        </div>
        {adaBobotBelum100 && (
          <div className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <div>
              <p className="font-semibold">Masih ada bobot yang belum 100% ({belum100.length} kompetensi):</p>
              <p className="mt-0.5 leading-relaxed text-destructive/90">
                {belum100.map((k) => `${k.nama} (${totalBobot[k.id] ?? 0}%)`).join(", ")}
              </p>
            </div>
          </div>
        )}
        {error && !adaBobotBelum100 && <p className="text-sm text-destructive">{error}</p>}
        <DialogFooter className="flex items-center justify-between sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={kosongkanSemua}
            disabled={pending || semuaNol}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            Reset (0 Semua)
          </Button>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>
              Batal
            </Button>
            <Button
              type="button"
              onClick={simpan}
              disabled={pending}
              className={cn(adaBobotBelum100 && "bg-destructive hover:bg-destructive/90")}
            >
              {pending ? "Menyimpan..." : "Simpan"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
