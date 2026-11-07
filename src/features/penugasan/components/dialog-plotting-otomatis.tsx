"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  RotateCcw,
  Shuffle,
  Sparkles,
  Users,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { importPlottingBanyakAction } from "@/features/penugasan/actions";
import type { PesertaPlottingRingkas } from "@/features/penugasan/queries";
import { cn } from "@/lib/utils";

interface MetodeItem {
  id: number;
  kode: string;
  nama: string;
}

interface AsesorItem {
  id: string;
  nama: string;
  email: string;
}

interface Props {
  kegiatanId: string;
  kegiatanJabatanId: string;
  peserta: PesertaPlottingRingkas[];
  metode: MetodeItem[];
  asesor: AsesorItem[];
  disabled?: boolean;
}

type Tahap = "kuota" | "pratinjau";

/**
 * Mengacak array secara merata menggunakan Fisher-Yates shuffle.
 */
function acakArray<T>(arr: T[]): T[] {
  const hasil = [...arr];
  for (let i = hasil.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = hasil[i];
    hasil[i] = hasil[j];
    hasil[j] = tmp;
  }
  return hasil;
}

/**
 * Algoritma Constraint Solver & Pairwise Swap untuk mengacak penugasan asesor ke peserta:
 * 1. Memastikan kuota tiap asesor pada tiap metode 100% sesuai input (`kuota[asesorId][metodeId]`).
 * 2. Meminimalkan pengulangan asesor yang sama pada 1 peserta di metode yang berbeda.
 *    - Jika jumlah asesor >= jumlah metode (dan kuota memungkinkan), tiap metode pada 1 peserta
 *      akan dinilai oleh asesor yang 100% berbeda (penalti = 0).
 *    - Jika jumlah metode > jumlah asesor (mis. 4 metode, 3 asesor), maka 1 asesor maksimal menilai
 *      ceil(M / A) metode pada peserta yang sama secara merata.
 */
function susunPenugasanAcak(
  peserta: PesertaPlottingRingkas[],
  metode: MetodeItem[],
  kuota: Record<string, Record<number, number>>,
): Record<string, Record<number, string>> {
  const nPeserta = peserta.length;
  const metodeIds = metode.map((m) => m.id);

  if (nPeserta === 0 || metodeIds.length === 0) return {};

  // Hitung penalti pengulangan asesor pada peserta yang sama:
  // sum_{peserta, asesor} max(0, count(peserta, asesor) - 1)^2
  function hitungPenalti(penugasanPerMetode: Map<number, string[]>): number {
    let penalti = 0;
    for (let pIdx = 0; pIdx < nPeserta; pIdx++) {
      const hitunganAsesor = new Map<string, number>();
      for (const mId of metodeIds) {
        const aId = penugasanPerMetode.get(mId)?.[pIdx];
        if (!aId) continue;
        hitunganAsesor.set(aId, (hitunganAsesor.get(aId) ?? 0) + 1);
      }
      for (const c of hitunganAsesor.values()) {
        if (c > 1) {
          penalti += (c - 1) * (c - 1);
        }
      }
    }
    return penalti;
  }

  let solusiTerbaik: Map<number, string[]> | null = null;
  let penaltiTerbaik = Number.POSITIVE_INFINITY;

  // Jalankan beberapa percobaan acak untuk menemukan penugasan dengan penalti minimum (0 jika memungkinkan)
  const MAKS_PERCOBAAN = 25;

  for (let coba = 0; coba < MAKS_PERCOBAAN; coba++) {
    const penugasanPerMetode = new Map<number, string[]>();
    const urutanMetode = acakArray(metodeIds);

    // 1. Inisialisasi greedy-random per metode sesuai kuota
    for (const mId of urutanMetode) {
      // Kumpulkan slot kuota asesor untuk metode mId
      const poolAsesor: string[] = [];
      for (const [asesorId, perMetode] of Object.entries(kuota)) {
        const jml = perMetode[mId] ?? 0;
        for (let k = 0; k < jml; k++) {
          poolAsesor.push(asesorId);
        }
      }
      const poolAcak = acakArray(poolAsesor);
      const hasilMetode = new Array<string>(nPeserta).fill("");
      const slotTerpakai = new Array<boolean>(poolAcak.length).fill(false);

      // Urutan peserta diacak agar tidak bias ke nomor urut atas
      const indeksPesertaAcak = acakArray(Array.from({ length: nPeserta }, (_, i) => i));

      for (const pIdx of indeksPesertaAcak) {
        // Cek asesor mana saja yang sudah menilai peserta pIdx di metode sebelumnya
        const sudahMenilai = new Set<string>();
        for (const [mLain, daftar] of penugasanPerMetode.entries()) {
          if (mLain !== mId && daftar[pIdx]) {
            sudahMenilai.add(daftar[pIdx]);
          }
        }

        // Cari slot di poolAcak yang asesornya belum menilai peserta ini
        let dipilihIdx = -1;
        for (let s = 0; s < poolAcak.length; s++) {
          if (!slotTerpakai[s] && !sudahMenilai.has(poolAcak[s])) {
            dipilihIdx = s;
            break;
          }
        }
        // Fallback jika terpaksa (misal jumlah metode > jumlah asesor)
        if (dipilihIdx === -1) {
          for (let s = 0; s < poolAcak.length; s++) {
            if (!slotTerpakai[s]) {
              dipilihIdx = s;
              break;
            }
          }
        }

        if (dipilihIdx !== -1) {
          slotTerpakai[dipilihIdx] = true;
          hasilMetode[pIdx] = poolAcak[dipilihIdx];
        }
      }

      penugasanPerMetode.set(mId, hasilMetode);
    }

    // 2. Optimasi Pairwise Swap di dalam tiap metode (menjaga kuota tetap 100% utuh)
    let adaPerbaikan = true;
    let iterasi = 0;
    while (adaPerbaikan && iterasi < 40) {
      adaPerbaikan = false;
      iterasi++;
      let penaltiSekarang = hitungPenalti(penugasanPerMetode);
      if (penaltiSekarang === 0) break;

      for (const mId of acakArray(metodeIds)) {
        const arr = penugasanPerMetode.get(mId)!;
        for (let i = 0; i < nPeserta; i++) {
          for (let j = i + 1; j < nPeserta; j++) {
            if (arr[i] === arr[j]) continue;
            // Coba tukar asesor peserta i dan peserta j pada metode mId
            const tmp = arr[i];
            arr[i] = arr[j];
            arr[j] = tmp;

            const penaltiBaru = hitungPenalti(penugasanPerMetode);
            if (penaltiBaru < penaltiSekarang) {
              penaltiSekarang = penaltiBaru;
              adaPerbaikan = true;
            } else {
              // Kembalikan jika tidak lebih baik
              arr[j] = arr[i];
              arr[i] = tmp;
            }
          }
        }
      }
    }

    const penaltiAkhir = hitungPenalti(penugasanPerMetode);
    if (penaltiAkhir < penaltiTerbaik) {
      penaltiTerbaik = penaltiAkhir;
      solusiTerbaik = penugasanPerMetode;
    }
    if (penaltiTerbaik === 0) break;
  }

  // Konversi ke Record<kegiatanPesertaId, Record<metodeId, asesorId>>
  const hasilAkhir: Record<string, Record<number, string>> = {};
  for (let pIdx = 0; pIdx < nPeserta; pIdx++) {
    const kpId = peserta[pIdx].kegiatanPesertaId;
    hasilAkhir[kpId] = {};
    for (const mId of metodeIds) {
      hasilAkhir[kpId][mId] = solusiTerbaik?.get(mId)?.[pIdx] ?? "";
    }
  }
  return hasilAkhir;
}

export function DialogPlottingOtomatis({
  kegiatanId,
  kegiatanJabatanId,
  peserta,
  metode,
  asesor,
  disabled,
}: Props) {
  const router = useRouter();
  const totalPeserta = peserta.length;

  const [open, setOpen] = useState(false);
  const [tahap, setTahap] = useState<Tahap>("kuota");
  const [pendingSimpan, startSimpan] = useTransition();

  // State asesor mana saja yang bertugas (default: semua asesor aktif terpilih)
  const [asesorAktifIds, setAsesorAktifIds] = useState<Set<string>>(
    () => new Set(asesor.map((a) => a.id)),
  );

  // State kuota: asesorId -> (metodeId -> jumlahPeserta)
  const [kuota, setKuota] = useState<Record<string, Record<number, number>>>(() =>
    buatKuotaBagiRata(
      asesor.map((a) => a.id),
      metode.map((m) => m.id),
      totalPeserta,
    ),
  );

  // State hasil pengacakan untuk pratinjau: kegiatanPesertaId -> (metodeId -> asesorId)
  const [hasilAcak, setHasilAcak] = useState<Record<string, Record<number, string>>>({});

  const petaAsesor = useMemo(() => new Map(asesor.map((a) => [a.id, a])), [asesor]);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      setTahap("kuota");
      // Pastikan state kuota sinkron bila jumlah peserta/asesor berubah
      const aktifList = asesor.filter((a) => asesorAktifIds.has(a.id)).map((a) => a.id);
      const targetAsesorIds = aktifList.length > 0 ? aktifList : asesor.map((a) => a.id);
      if (aktifList.length === 0) {
        setAsesorAktifIds(new Set(targetAsesorIds));
      }
      const semuaNol = Object.values(kuota).every((perM) =>
        Object.values(perM).every((v) => v === 0),
      );
      if (semuaNol && totalPeserta > 0) {
        setKuota(
          buatKuotaBagiRata(
            targetAsesorIds,
            metode.map((m) => m.id),
            totalPeserta,
          ),
        );
      }
    }
  }

  function toggleAsesorAktif(asesorId: string, centang: boolean) {
    const next = new Set(asesorAktifIds);
    if (centang) {
      next.add(asesorId);
    } else {
      next.delete(asesorId);
      // Nol-kan kuota asesor yang dinonaktifkan
      setKuota((prev) => ({
        ...prev,
        [asesorId]: Object.fromEntries(metode.map((m) => [m.id, 0])),
      }));
    }
    setAsesorAktifIds(next);
  }

  function ubahKuotaSel(asesorId: string, metodeId: number, nilaiRaw: string) {
    const angka = nilaiRaw === "" ? 0 : Math.max(0, Math.min(totalPeserta, parseInt(nilaiRaw, 10) || 0));
    setKuota((prev) => ({
      ...prev,
      [asesorId]: {
        ...(prev[asesorId] ?? {}),
        [metodeId]: angka,
      },
    }));
  }

  // Quick Fill 1: Bagi rata peserta ke seluruh asesor aktif di setiap metode (dengan rotasi sisa)
  function terapkanBagiRata() {
    const aktifIds = asesor.filter((a) => asesorAktifIds.has(a.id)).map((a) => a.id);
    if (aktifIds.length === 0) {
      toast.error("Pilih minimal 1 asesor yang bertugas terlebih dahulu");
      return;
    }
    const baru = buatKuotaBagiRata(
      aktifIds,
      metode.map((m) => m.id),
      totalPeserta,
      asesor.map((a) => a.id),
    );
    setKuota(baru);
  }

  // Quick Fill 2: 1 Asesor memegang penuh 1 metode secara bergantian/rotasi
  // (Jika metode > asesor, asesor ke-1 dapat metode tambahan, dst.)
  function terapkanSatuAsesorPerMetode() {
    const aktifIds = asesor.filter((a) => asesorAktifIds.has(a.id)).map((a) => a.id);
    if (aktifIds.length === 0) {
      toast.error("Pilih minimal 1 asesor yang bertugas terlebih dahulu");
      return;
    }
    const baru: Record<string, Record<number, number>> = {};
    for (const a of asesor) {
      baru[a.id] = Object.fromEntries(metode.map((m) => [m.id, 0]));
    }
    metode.forEach((m, mIdx) => {
      const asesorTerpilihId = aktifIds[mIdx % aktifIds.length];
      baru[asesorTerpilihId][m.id] = totalPeserta;
    });
    setKuota(baru);
  }

  function resetKuotaNol() {
    const baru: Record<string, Record<number, number>> = {};
    for (const a of asesor) {
      baru[a.id] = Object.fromEntries(metode.map((m) => [m.id, 0]));
    }
    setKuota(baru);
  }

  // Hitung total kuota per metode dan validasi
  const totalPerMetode = useMemo(() => {
    const hasil: Record<number, number> = {};
    for (const m of metode) {
      let sum = 0;
      for (const a of asesor) {
        if (!asesorAktifIds.has(a.id)) continue;
        sum += kuota[a.id]?.[m.id] ?? 0;
      }
      hasil[m.id] = sum;
    }
    return hasil;
  }, [metode, asesor, asesorAktifIds, kuota]);

  const semuaMetodePas = useMemo(() => {
    if (asesorAktifIds.size === 0 || totalPeserta === 0) return false;
    return metode.every((m) => totalPerMetode[m.id] === totalPeserta);
  }, [metode, totalPerMetode, totalPeserta, asesorAktifIds.size]);

  function jalankanPengacakan() {
    if (!semuaMetodePas) {
      toast.error(`Pastikan total kuota pada setiap metode tepat berjumlah ${totalPeserta} peserta`);
      return;
    }
    // Filter kuota hanya untuk asesor yang dicentang
    const kuotaAktif: Record<string, Record<number, number>> = {};
    for (const a of asesor) {
      if (asesorAktifIds.has(a.id)) {
        kuotaAktif[a.id] = kuota[a.id] ?? {};
      }
    }
    const hasil = susunPenugasanAcak(peserta, metode, kuotaAktif);
    setHasilAcak(hasil);
    setTahap("pratinjau");
  }

  function simpanKeDatabase() {
    startSimpan(async () => {
      const payload = peserta.map((kp) => ({
        kegiatanPesertaId: kp.kegiatanPesertaId,
        plotting: metode.map((m) => ({
          metodeId: m.id,
          asesorId: hasilAcak[kp.kegiatanPesertaId]?.[m.id] || null,
        })),
      }));

      const res = await importPlottingBanyakAction(kegiatanId, kegiatanJabatanId, payload);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(
        `Penugasan otomatis berhasil diterapkan untuk ${res.hasil.totalPeserta} peserta (${res.hasil.totalPenugasan} penugasan metode)`,
      );
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="default" size="sm" disabled={disabled} className="gap-1.5">
          <Wand2 className="size-4" />
          <span>Set Otomatis Asesor</span>
        </Button>
      </DialogTrigger>

      {open && (
      <DialogContent className="w-[95vw] sm:max-w-4xl lg:max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wand2 className="size-5 text-primary" />
            <span>Set Otomatis Penugasan Asesor (Random &amp; Rotasi Silang)</span>
          </DialogTitle>
          <DialogDescription>
            {tahap === "kuota"
              ? "Tentukan pembagian tugas asesor per metode (jumlah peserta yang dinilai). Sistem akan mengacak pasangan peserta sehingga setiap metode dinilai oleh asesor yang berbeda."
              : "Periksa pratinjau hasil pengacakan penugasan asesor di bawah ini sebelum diterapkan ke sistem."}
          </DialogDescription>
        </DialogHeader>

        {/* Indikator Langkah */}
        <div className="-mt-1 flex items-center gap-2 text-xs text-muted-foreground">
          <Badge variant={tahap === "kuota" ? "default" : "secondary"} className="text-[11px]">
            1. Atur Kuota Pembagian Tugas
          </Badge>
          <span>→</span>
          <Badge variant={tahap === "pratinjau" ? "default" : "outline"} className="text-[11px]">
            2. Pratinjau &amp; Terapkan Hasil Acak
          </Badge>
        </div>

        {tahap === "kuota" && (
          <div className="flex flex-col gap-4">
            {/* Bar Informasi & Tombol Isi Otomatis */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 rounded-xl border bg-muted/30 p-3.5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Badge variant="secondary" className="gap-1 font-semibold">
                  <Users className="size-3.5" />
                  Total Peserta: {totalPeserta} orang
                </Badge>
                <Badge variant="outline">
                  {metode.length} Metode Simulasi
                </Badge>
                <Badge variant="outline">
                  {asesorAktifIds.size} dari {asesor.length} Asesor Bertugas
                </Badge>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-muted-foreground mr-1">Isi Cepat Kuota:</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={terapkanBagiRata}
                  className="h-7 px-2.5 text-xs gap-1"
                >
                  <Sparkles className="size-3" />
                  Bagi Rata per Metode
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={terapkanSatuAsesorPerMetode}
                  className="h-7 px-2.5 text-xs gap-1"
                >
                  <Shuffle className="size-3" />
                  1 Asesor / Metode (Rotasi)
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={resetKuotaNol}
                  className="h-7 px-2 text-xs text-muted-foreground"
                >
                  <RotateCcw className="size-3 mr-1" />
                  Reset 0
                </Button>
              </div>
            </div>

            {/* Info jika jumlah metode > jumlah asesor aktif */}
            {asesorAktifIds.size > 0 && metode.length > asesorAktifIds.size && (
              <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-300">
                <AlertCircle className="size-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <div>
                  Jumlah metode simulasi (<strong>{metode.length} metode</strong>) melebihi jumlah asesor yang bertugas (
                  <strong>{asesorAktifIds.size} asesor</strong>). Sistem otomatis mengizinkan 1 asesor menilai hingga{" "}
                  <strong>{Math.ceil(metode.length / asesorAktifIds.size)} metode</strong> pada peserta yang sama secara
                  proporsional sesuai kuota pembagian tugas.
                </div>
              </div>
            )}

            {/* Tabel Matriks Input Kuota (Asesor x Metode) */}
            <div className="overflow-x-auto rounded-xl border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead className="w-10 pl-4 text-center">Aktif</TableHead>
                    <TableHead className="min-w-[180px]">Asesor Penilai</TableHead>
                    {metode.map((m) => (
                      <TableHead key={m.id} className="text-center min-w-[130px]">
                        <div className="flex flex-col items-center">
                          <span className="font-semibold text-foreground">{m.nama}</span>
                          <span className="text-[10px] font-normal text-muted-foreground">
                            (Maks {totalPeserta} peserta)
                          </span>
                        </div>
                      </TableHead>
                    ))}
                    <TableHead className="text-center pr-4 w-28">Total Tugas</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {asesor.map((a) => {
                    const aktif = asesorAktifIds.has(a.id);
                    const totalTugasAsesor = metode.reduce(
                      (acc, m) => acc + (aktif ? (kuota[a.id]?.[m.id] ?? 0) : 0),
                      0,
                    );

                    return (
                      <TableRow key={a.id} className={cn(!aktif && "opacity-50 bg-muted/20")}>
                        <TableCell className="pl-4 text-center">
                          <Checkbox
                            checked={aktif}
                            onCheckedChange={(v) => toggleAsesorAktif(a.id, v === true)}
                          />
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium text-xs sm:text-sm">{a.nama}</span>
                            <span className="text-[11px] text-muted-foreground">{a.email}</span>
                          </div>
                        </TableCell>
                        {metode.map((m) => {
                          const nilai = aktif ? (kuota[a.id]?.[m.id] ?? 0) : 0;
                          return (
                            <TableCell key={m.id} className="text-center">
                              <Input
                                type="number"
                                min={0}
                                max={totalPeserta}
                                disabled={!aktif}
                                value={nilai}
                                onChange={(e) => ubahKuotaSel(a.id, m.id, e.target.value)}
                                className="mx-auto h-8 w-20 text-center font-mono text-xs"
                              />
                            </TableCell>
                          );
                        })}
                        <TableCell className="text-center pr-4">
                          <Badge variant={totalTugasAsesor > 0 ? "secondary" : "outline"} className="font-mono text-xs">
                            {totalTugasAsesor} tugas
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}

                  {/* Baris Footer Validasi Total Kuota per Metode */}
                  <TableRow className="bg-muted/50 font-semibold border-t-2">
                    <TableCell colSpan={2} className="pl-4 text-xs">
                      Total Kuota Peserta per Metode (Wajib = {totalPeserta})
                    </TableCell>
                    {metode.map((m) => {
                      const sum = totalPerMetode[m.id] ?? 0;
                      const pas = sum === totalPeserta;
                      return (
                        <TableCell key={m.id} className="text-center">
                          <Badge
                            variant={pas ? "default" : "destructive"}
                            className={cn(
                              "font-mono text-xs",
                              pas && "bg-emerald-600 hover:bg-emerald-600 text-white",
                            )}
                          >
                            {sum} / {totalPeserta} peserta
                          </Badge>
                        </TableCell>
                      );
                    })}
                    <TableCell className="text-center pr-4 font-mono text-xs">
                      {Object.values(totalPerMetode).reduce((a, b) => a + b, 0)}/{totalPeserta * metode.length}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>

            {!semuaMetodePas && (
              <p className="text-xs text-destructive flex items-center gap-1.5">
                <AlertCircle className="size-3.5 shrink-0" />
                <span>
                  Total kuota pada setiap kolom metode harus tepat berjumlah <strong>{totalPeserta} peserta</strong>{" "}
                  sebelum penugasan dapat diacak.
                </span>
              </p>
            )}

            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Batal
              </Button>
              <Button
                type="button"
                onClick={jalankanPengacakan}
                disabled={!semuaMetodePas}
                className="gap-1.5"
              >
                <Shuffle className="size-4" />
                <span>Acak &amp; Lihat Pratinjau</span>
              </Button>
            </DialogFooter>
          </div>
        )}

        {tahap === "pratinjau" && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-xl border bg-muted/30 p-3.5">
              <div className="flex items-center gap-2 text-xs">
                <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                <span>
                  Berhasil menyusun penugasan acak untuk <strong>{totalPeserta} peserta</strong> pada{" "}
                  <strong>{metode.length} metode simulasi</strong>.
                </span>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={jalankanPengacakan}
                disabled={pendingSimpan}
                className="h-8 text-xs gap-1.5 shrink-0"
              >
                <Shuffle className="size-3.5" />
                <span>Acak Ulang Kombinasi</span>
              </Button>
            </div>

            {/* Tabel Pratinjau Hasil Plotting per Peserta */}
            <div className="max-h-96 overflow-auto rounded-xl border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead className="w-12 pl-4 text-center">No.</TableHead>
                    <TableHead className="min-w-[170px]">Peserta</TableHead>
                    {metode.map((m) => (
                      <TableHead key={m.id} className="min-w-[140px]">
                        {m.nama}
                      </TableHead>
                    ))}
                    <TableHead className="pr-4 text-right">Distribusi Asesor</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {peserta.map((kp, idx) => {
                    const mapMetode = hasilAcak[kp.kegiatanPesertaId] ?? {};
                    const asesorUnik = new Set(Object.values(mapMetode).filter(Boolean));
                    const semuaBeda = asesorUnik.size === metode.length;

                    return (
                      <TableRow key={kp.kegiatanPesertaId}>
                        <TableCell className="pl-4 text-center font-mono text-xs text-muted-foreground">
                          {kp.noUrut ?? idx + 1}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium text-xs sm:text-sm">{kp.nama}</span>
                            <span className="font-mono text-[11px] text-muted-foreground">{kp.nip}</span>
                          </div>
                        </TableCell>
                        {metode.map((m) => {
                          const aId = mapMetode[m.id];
                          const infoAsesor = aId ? petaAsesor.get(aId) : null;
                          return (
                            <TableCell key={m.id}>
                              {infoAsesor ? (
                                <Badge variant="secondary" className="font-medium text-xs">
                                  {infoAsesor.nama}
                                </Badge>
                              ) : (
                                <span className="text-xs text-muted-foreground">-</span>
                              )}
                            </TableCell>
                          );
                        })}
                        <TableCell className="pr-4 text-right">
                          {semuaBeda ? (
                            <Badge
                              variant="outline"
                              className="border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-[11px]"
                            >
                              {asesorUnik.size} asesor berbeda
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-[11px]">
                              {asesorUnik.size} asesor ({metode.length} metode)
                            </Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setTahap("kuota")}
                disabled={pendingSimpan}
              >
                Kembali Atur Kuota
              </Button>
              <Button
                type="button"
                onClick={simpanKeDatabase}
                disabled={pendingSimpan}
                className="gap-1.5"
              >
                <CheckCircle2 className="size-4" />
                <span>{pendingSimpan ? "Menyimpan Penugasan..." : "Terapkan Penugasan"}</span>
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
      )}
    </Dialog>
  );
}

/**
 * Helper pembagian kuota rata per metode dengan rotasi sisa agar beban antar-asesor seimbang
 * dan urutan asesor bergeser di tiap metode.
 */
function buatKuotaBagiRata(
  aktifAsesorIds: string[],
  metodeIds: number[],
  totalPeserta: number,
  semuaAsesorIds: string[] = aktifAsesorIds,
): Record<string, Record<number, number>> {
  const hasil: Record<string, Record<number, number>> = {};
  for (const aId of semuaAsesorIds) {
    hasil[aId] = Object.fromEntries(metodeIds.map((mId) => [mId, 0]));
  }

  const jmlAsesor = aktifAsesorIds.length;
  if (jmlAsesor === 0 || totalPeserta === 0) return hasil;

  metodeIds.forEach((mId, mIdx) => {
    const dasar = Math.floor(totalPeserta / jmlAsesor);
    const sisa = totalPeserta % jmlAsesor;

    for (let i = 0; i < jmlAsesor; i++) {
      // Geser indeks awal berdasarkan mIdx supaya metode yang berbeda memprioritaskan asesor berbeda
      const idxAsesor = (i + mIdx) % jmlAsesor;
      const aId = aktifAsesorIds[idxAsesor];
      hasil[aId][mId] = dasar + (i < sisa ? 1 : 0);
    }
  });

  return hasil;
}
