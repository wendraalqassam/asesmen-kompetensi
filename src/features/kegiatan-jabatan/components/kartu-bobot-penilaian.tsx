"use client";

import { Fragment, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, Pencil, RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { KategoriKompetensi } from "@/generated/prisma/client";
import { totalBobotPerKompetensi } from "@/features/skoring/hitung";
import { LABEL_KATEGORI_KOMPETENSI } from "@/features/master/components/badge-kategori-kompetensi";
import { simpanBobotDanLevelAction } from "@/features/kegiatan-jabatan/actions";

interface Props {
  kegiatanId: string;
  kegiatanJabatanId: string;
  /** Hanya metode yang sudah dipilih di card Metode. */
  metodeSemua: { id: number; nama: string; kode: string }[];
  /** Hanya kompetensi yang sudah dipilih di Kompetensi Simulasi. */
  kompetensiSemua: { id: number; nama: string; kategori: KategoriKompetensi; levelStandar: number | null }[];
  /** metodeId -> kompetensiId -> bobot, saat ini. */
  awal: Record<number, Record<number, number>>;
  /** Dikunci sejak status "berlangsung" — lihat features/kegiatan/service.ts pengaturanTerkunci. */
  terkunci: boolean;
}

const URUTAN_KATEGORI: KategoriKompetensi[] = ["manajerial", "sosial_kultural", "teknis"];
const HURUF = "ABCDEFGHIJ";

export function KartuBobotPenilaian({
  kegiatanId,
  kegiatanJabatanId,
  metodeSemua,
  kompetensiSemua,
  awal,
  terkunci,
}: Props) {
  function buatNilaiAwal() {
    return Object.fromEntries(
      metodeSemua.map((m) => [
        m.id,
        Object.fromEntries(kompetensiSemua.map((k) => [k.id, awal[m.id]?.[k.id] ? String(awal[m.id][k.id]) : ""])),
      ]),
    );
  }

  function buatLevelAwal() {
    return Object.fromEntries(
      kompetensiSemua.map((k) => [k.id, k.levelStandar != null ? `${k.levelStandar}` : ""]),
    );
  }

  const [isEditing, setIsEditing] = useState(false);
  const [nilai, setNilai] = useState<Record<number, Record<number, string>>>(buatNilaiAwal);
  const [level, setLevel] = useState<Record<number, string>>(buatLevelAwal);
  const [error, setError] = useState<string | null>(null);
  const [sorot, setSorot] = useState<number | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const barisRef = useRef<Record<number, HTMLTableRowElement | null>>({});

  function sorotBaris(kompetensiId: number) {
    barisRef.current[kompetensiId]?.scrollIntoView({ behavior: "smooth", block: "center" });
    setSorot(kompetensiId);
    setTimeout(() => setSorot((s) => (s === kompetensiId ? null : s)), 2500);
  }

  function ubahBobot(metodeId: number, kompetensiId: number, bobot: string) {
    setNilai((prev) => ({
      ...prev,
      [metodeId]: { ...prev[metodeId], [kompetensiId]: bobot },
    }));
  }

  function ubahLevel(kompetensiId: number, levelBaru: string) {
    if (levelBaru === "") {
      setLevel((prev) => ({ ...prev, [kompetensiId]: "" }));
      return;
    }
    const num = parseInt(levelBaru, 10);
    if (!isNaN(num)) {
      if (num < 1) {
        // Jangan perbolehkan 0 atau minus
        setLevel((prev) => ({ ...prev, [kompetensiId]: "" }));
        return;
      }
      if (num > 5) {
        // Maksimal input 1-5
        setLevel((prev) => ({ ...prev, [kompetensiId]: "5" }));
        return;
      }
      setLevel((prev) => ({ ...prev, [kompetensiId]: `${num}` }));
    }
  }

  function batal() {
    setNilai(buatNilaiAwal());
    setLevel(buatLevelAwal());
    setError(null);
    setIsEditing(false);
    toast.info("Perubahan bobot penilaian dibatalkan");
  }

  if (metodeSemua.length === 0 || kompetensiSemua.length === 0) {
    return (
      <div className="p-6">
        <p className="text-sm text-muted-foreground">
          Pilih minimal satu Metode dan satu Kompetensi Simulasi dulu sebelum mengatur Bobot Penilaian.
        </p>
      </div>
    );
  }

  const totalBobot = totalBobotPerKompetensi(
    kompetensiSemua.map((k) => k.id),
    metodeSemua.flatMap((m) =>
      kompetensiSemua.map((k) => ({ kompetensiId: k.id, bobot: Number(nilai[m.id]?.[k.id]) || 0 })),
    ),
  );

  const kelompok = URUTAN_KATEGORI.map((kategori) => ({
    kategori,
    kompetensi: kompetensiSemua.filter((k) => k.kategori === kategori),
  })).filter((g) => g.kompetensi.length > 0);

  const belumPas = kompetensiSemua.filter((k) => (totalBobot[k.id] ?? 0) !== 100);

  function simpanSemua() {
    setError(null);

    // Validasi Level: Semua kompetensi wajib diisi level 1-5, tidak boleh NULL, kosong, atau 0
    const levelKosongAtauSalah = kompetensiSemua.filter((k) => {
      const strVal = level[k.id]?.trim();
      const val = Number(strVal);
      return !strVal || isNaN(val) || val < 1 || val > 5 || !Number.isInteger(val);
    });

    if (levelKosongAtauSalah.length > 0) {
      const rincian = levelKosongAtauSalah.map((k) => k.nama).join(", ");
      const pesan = `Level standar wajib diisi (1 - 5) dan tidak boleh kosong atau 0: ${rincian}`;
      setError(pesan);
      toast.error("Level Standar belum lengkap", {
        description: `Terdapat ${levelKosongAtauSalah.length} kompetensi yang Level-nya belum diisi (1-5): ${rincian}`,
      });
      sorotBaris(levelKosongAtauSalah[0].id);
      return;
    }

    // Validasi: Wajib 100% per kompetensi
    if (belumPas.length > 0) {
      const rincian = belumPas.map((k) => `${k.nama} (${totalBobot[k.id] ?? 0}%)`).join(", ");
      const pesan = `Masih ada bobot yang belum 100%: ${rincian}`;
      setError(pesan);
      toast.error("Masih ada bobot yang belum 100%", {
        description: `Terdapat ${belumPas.length} kompetensi yang total bobotnya belum tepat 100%. Masing-masing baris harus tepat 100% untuk dapat disimpan.`,
      });
      sorotBaris(belumPas[0].id);
      return;
    }

    // Siapkan sel bobot (> 0)
    const bobotSel = metodeSemua.flatMap((m) =>
      kompetensiSemua
        .map((k) => ({ metodeId: m.id, kompetensiId: k.id, bobot: Number(nilai[m.id]?.[k.id]) || 0 }))
        .filter((s) => s.bobot > 0),
    );

    // Siapkan sel level standar (1-5)
    const levelSel = kompetensiSemua.map((k) => ({
      kompetensiId: k.id,
      levelStandar: Number(level[k.id]),
    }));

    startTransition(async () => {
      const hasil = await simpanBobotDanLevelAction(kegiatanId, kegiatanJabatanId, bobotSel, levelSel);
      if (!hasil.ok) {
        setError(hasil.error);
        toast.error("Gagal menyimpan bobot penilaian", { description: hasil.error });
        return;
      }
      toast.success("Bobot penilaian dan level standar berhasil disimpan");
      setIsEditing(false);
      setError(null);
      router.refresh();
    });
  }

  const jumlahKolom = 3 + metodeSemua.length + 1; // No, Kompetensi, Level, ...metode, Total
  const nomorUrut = new Map<number, number>();
  for (const g of kelompok) {
    for (const k of g.kompetensi) nomorUrut.set(k.id, nomorUrut.size + 1);
  }

  return (
    <div className="flex flex-col">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-3 border-b bg-muted/20">
        <div className="flex items-center gap-2">
          {isEditing ? (
            <Badge variant="default" className="text-xs gap-1 py-1">
              <Pencil className="size-3" />
              <span>Mode Edit Aktif</span>
            </Badge>
          ) : (
            <Badge variant="outline" className="text-xs text-muted-foreground gap-1 py-1">
              <span>Mode Baca Saja</span>
            </Badge>
          )}
          <span className="text-xs text-muted-foreground hidden sm:inline">
            {isEditing
              ? "Ubah bobot dan level standar. Total tiap kompetensi wajib 100% untuk disimpan."
              : "Form dalam status terkunci. Klik tombol Edit untuk mengubah angka."}
          </span>
        </div>

        {!terkunci ? (
          <div className="flex items-center gap-2">
            {isEditing ? (
              <>
                <Button type="button" variant="outline" size="sm" onClick={batal} disabled={pending}>
                  <RotateCcw className="size-3.5 mr-1" />
                  <span>Batal</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={simpanSemua}
                  disabled={pending}
                  className={cn("gap-1.5", belumPas.length > 0 && "bg-destructive hover:bg-destructive/90")}
                >
                  <Save className="size-4" />
                  <span>{pending ? "Menyimpan..." : "Simpan Bobot"}</span>
                </Button>
              </>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsEditing(true)}
                className="gap-1.5"
              >
                <Pencil className="size-4" />
                <span>Edit Bobot & Level</span>
              </Button>
            )}
          </div>
        ) : (
          <span className="text-xs text-muted-foreground italic">
            Terkunci — Target Jabatan sudah berlangsung
          </span>
        )}
      </div>

      {/* Warning Banner ketika Mode Edit Aktif & Ada Bobot Belum 100% */}
      {isEditing && belumPas.length > 0 && (
        <div className="mx-6 my-3 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive flex items-start gap-2">
          <AlertCircle className="size-4 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold">
              Masih ada bobot yang belum bernilai 100% ({belumPas.length} kompetensi):
            </p>
            <p className="mt-1 leading-relaxed text-destructive/90 flex flex-wrap gap-1">
              {belumPas.map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => sorotBaris(k.id)}
                  className="inline-block px-1.5 py-0.5 rounded bg-destructive/15 font-medium underline underline-offset-2 hover:bg-destructive/25 transition-colors"
                >
                  {k.nama}: {totalBobot[k.id] ?? 0}%
                </button>
              ))}
            </p>
            <p className="mt-1 text-[11px] opacity-80">
              Setiap baris kompetensi harus memiliki total bobot tepat 100% agar perubahan dapat disimpan.
            </p>
          </div>
        </div>
      )}

      {error && !isEditing && (
        <p className="mx-6 my-2 text-xs text-destructive">{error}</p>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12 pl-6">No.</TableHead>
              <TableHead>Kompetensi</TableHead>
              <TableHead className="text-center">Level</TableHead>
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
                    <TableRow
                      key={k.id}
                      ref={(el) => {
                        barisRef.current[k.id] = el;
                      }}
                      className={cn(sorot === k.id && "bg-destructive/15 transition-colors duration-500")}
                    >
                      <TableCell className="pl-6 text-muted-foreground">{nomorUrut.get(k.id)}</TableCell>
                      <TableCell className="font-medium">{k.nama}</TableCell>
                      <TableCell className="p-1 text-center font-medium">
                        {isEditing ? (
                          <Input
                            type="number"
                            min={1}
                            max={5}
                            step={1}
                            placeholder="1-5"
                            className={cn(
                              "mx-auto h-8 w-14 text-center text-xs font-semibold",
                              (!level[k.id] || Number(level[k.id]) < 1 || Number(level[k.id]) > 5) &&
                                "border-destructive text-destructive",
                            )}
                            value={level[k.id] ?? ""}
                            onChange={(e) => ubahLevel(k.id, e.target.value)}
                            title="Level Standar kompetensi ini (1-5)"
                          />
                        ) : (
                          <span
                            className={cn(
                              "inline-block min-w-8 py-1 px-2 text-center text-xs font-semibold rounded border",
                              k.levelStandar
                                ? "bg-muted/40 text-foreground"
                                : "bg-muted/20 text-muted-foreground border-dashed",
                            )}
                          >
                            {k.levelStandar ?? "-"}
                          </span>
                        )}
                      </TableCell>
                      {metodeSemua.map((m) => {
                        const nilaiSel = nilai[m.id]?.[k.id] ?? "";
                        return (
                          <TableCell key={m.id} className={cn("p-1 text-center", !nilaiSel && "bg-muted/20")}>
                            {isEditing ? (
                              <Input
                                type="number"
                                min={0}
                                max={100}
                                step={1}
                                className="mx-auto h-8 w-16 text-center text-xs"
                                placeholder="-"
                                value={nilaiSel}
                                onChange={(e) => ubahBobot(m.id, k.id, e.target.value)}
                              />
                            ) : (
                              <span
                                className={cn(
                                  "inline-block min-w-10 py-1 px-2 text-center text-xs rounded",
                                  nilaiSel ? "font-semibold bg-background border shadow-2xs" : "text-muted-foreground/60",
                                )}
                              >
                                {nilaiSel ? `${nilaiSel}%` : "-"}
                              </span>
                            )}
                          </TableCell>
                        );
                      })}
                      <TableCell
                        className={cn(
                          "pr-6 text-center font-bold text-xs",
                          total !== 100 ? "text-destructive" : "text-foreground",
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

      {/* Bottom Bar saat Mode Edit */}
      {isEditing && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t px-6 py-3 bg-muted/20">
          <span className="text-xs text-muted-foreground">
            {belumPas.length > 0 ? (
              <span className="text-destructive font-medium">
                ⚠️ Masih ada {belumPas.length} kompetensi yang belum bernilai 100%
              </span>
            ) : (
              <span className="text-foreground font-medium flex items-center gap-1">
                <Check className="size-3.5 text-primary" /> Seluruh kompetensi sudah pas 100%
              </span>
            )}
          </span>
          <div className="flex items-center gap-2 self-end sm:self-auto">
            <Button type="button" variant="outline" size="sm" onClick={batal} disabled={pending}>
              <RotateCcw className="size-3.5 mr-1" />
              <span>Batal</span>
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={simpanSemua}
              disabled={pending}
              className={cn("gap-1.5", belumPas.length > 0 && "bg-destructive hover:bg-destructive/90")}
            >
              <Save className="size-4" />
              <span>{pending ? "Menyimpan..." : "Simpan Bobot"}</span>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
