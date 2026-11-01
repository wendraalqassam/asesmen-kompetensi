"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Edit3, Loader2 } from "lucide-react";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ubahKamusKompetensiAction } from "@/features/kamus-kompetensi/actions";
import type { KategoriKompetensi } from "@/generated/prisma/client";

interface LevelData {
  level: number;
  deskripsi: string;
  indikatorText: string;
}

interface Props {
  kompetensi: {
    id: number;
    kode: string;
    nama: string;
    kategori: KategoriKompetensi;
    definisi: string | null;
    levels: {
      level: number;
      namaLevel: string | null;
      deskripsi: string;
      indikator: string[];
    }[];
  };
}

const KONFIGURASI_LEVEL: Record<
  number,
  { label: string; activeClass: string; inactiveClass: string; containerBg: string }
> = {
  1: {
    label: "Level 1",
    activeClass: "bg-[#bae6fd] text-sky-950 border-sky-400 font-bold shadow-sm",
    inactiveClass: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-[#bae6fd]/50",
    containerBg: "bg-[#bae6fd]/20 border-sky-200 dark:border-sky-900/50",
  },
  2: {
    label: "Level 2",
    activeClass: "bg-[#fed7aa] text-amber-950 border-amber-400 font-bold shadow-sm",
    inactiveClass: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-[#fed7aa]/50",
    containerBg: "bg-[#fed7aa]/20 border-amber-200 dark:border-amber-900/50",
  },
  3: {
    label: "Level 3",
    activeClass: "bg-[#bbf7d0] text-emerald-950 border-emerald-400 font-bold shadow-sm",
    inactiveClass: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-[#bbf7d0]/50",
    containerBg: "bg-[#bbf7d0]/20 border-emerald-200 dark:border-emerald-900/50",
  },
  4: {
    label: "Level 4",
    activeClass: "bg-[#fbcfe8] text-pink-950 border-pink-400 font-bold shadow-sm",
    inactiveClass: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-[#fbcfe8]/50",
    containerBg: "bg-[#fbcfe8]/20 border-pink-200 dark:border-pink-900/50",
  },
  5: {
    label: "Level 5",
    activeClass: "bg-[#fef08a] text-yellow-950 border-yellow-400 font-bold shadow-sm",
    inactiveClass: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-[#fef08a]/50",
    containerBg: "bg-[#fef08a]/20 border-yellow-200 dark:border-yellow-900/50",
  },
};

export function DialogEditKamus({ kompetensi }: Props) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [activeLevel, setActiveLevel] = useState<number>(1);
  const router = useRouter();

  const [kode, setKode] = useState(kompetensi.kode);
  const [nama, setNama] = useState(kompetensi.nama);
  const [kategori, setKategori] = useState<KategoriKompetensi>(kompetensi.kategori);
  const [definisi, setDefinisi] = useState(kompetensi.definisi ?? "");

  // Inisialisasi level 1 s.d. 5
  const initialLevels: LevelData[] = [1, 2, 3, 4, 5].map((lvlNum) => {
    const existing = kompetensi.levels.find((l) => l.level === lvlNum);
    return {
      level: lvlNum,
      deskripsi: existing?.deskripsi || existing?.namaLevel || "",
      indikatorText: existing?.indikator.join("\n") ?? "",
    };
  });

  const [levels, setLevels] = useState<LevelData[]>(initialLevels);

  function resetForm() {
    setKode(kompetensi.kode);
    setNama(kompetensi.nama);
    setKategori(kompetensi.kategori);
    setDefinisi(kompetensi.definisi ?? "");
    setLevels(initialLevels);
    setActiveLevel(1);
    setError(null);
  }

  function handleLevelChange(levelNum: number, field: keyof LevelData, value: string) {
    setLevels((prev) =>
      prev.map((l) => (l.level === levelNum ? { ...l, [field]: value } : l)),
    );
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const payload = {
        kode,
        nama,
        kategori,
        definisi,
        levels: levels.map((l) => ({
          level: l.level,
          namaLevel: l.deskripsi,
          deskripsi: l.deskripsi,
          indikator: l.indikatorText
            .split("\n")
            .map((s) => s.trim())
            .filter((s) => s.length > 0),
        })),
      };

      const res = await ubahKamusKompetensiAction(kompetensi.id, payload);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setOpen(false);
      router.refresh();
    });
  }

  const currentLevelData = levels.find((l) => l.level === activeLevel)!;
  const configActive = KONFIGURASI_LEVEL[activeLevel];
  const jumlahIndikator = currentLevelData.indikatorText
    .split("\n")
    .map((s) => s.trim())
    .filter((s) => s.length > 0).length;

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (v) resetForm();
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5 h-7 text-xs font-medium">
          <Edit3 className="size-3.5" />
          Edit Master
        </Button>
      </DialogTrigger>
      <DialogContent className="w-[95vw] sm:max-w-4xl lg:max-w-5xl max-h-[92vh] overflow-y-auto p-6 sm:p-8">
        <DialogHeader className="border-b pb-3">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
              {kompetensi.kode}
            </span>
            <DialogTitle className="text-xl font-bold">Edit Kamus Kompetensi</DialogTitle>
          </div>
          <DialogDescription className="text-sm text-muted-foreground mt-1">
            Ubah master definisi dan butir indikator perilaku Level 1 s.d. Level 5 untuk acuan penilaian baku.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="flex flex-col gap-6 pt-3">
          {/* Identitas Kompetensi */}
          <div className="flex flex-col gap-4 bg-muted/30 p-5 rounded-xl border">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Informasi Umum Kompetensi
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-kode" className="text-xs font-semibold">
                  Kode
                </Label>
                <Input
                  id="edit-kode"
                  value={kode}
                  onChange={(e) => setKode(e.target.value.toUpperCase())}
                  required
                  maxLength={10}
                  className="font-mono text-sm"
                />
              </div>
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <Label htmlFor="edit-nama" className="text-xs font-semibold">
                  Nama Kompetensi
                </Label>
                <Input
                  id="edit-nama"
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  required
                  className="text-sm"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-kategori" className="text-xs font-semibold">
                  Kategori
                </Label>
                <Select value={kategori} onValueChange={(v) => setKategori(v as KategoriKompetensi)}>
                  <SelectTrigger id="edit-kategori" className="text-sm w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="manajerial">Manajerial</SelectItem>
                    <SelectItem value="sosial_kultural">Sosial Kultural</SelectItem>
                    <SelectItem value="teknis">Teknis</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-definisi" className="text-xs font-semibold">
                Definisi Kompetensi
              </Label>
              <Textarea
                id="edit-definisi"
                value={definisi}
                onChange={(e) => setDefinisi(e.target.value)}
                rows={3}
                className="text-sm leading-relaxed"
                placeholder="Pengertian atau definisi umum kompetensi..."
              />
            </div>
          </div>

          {/* Section Level & Indikator */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-foreground">
                  Deskripsi & Indikator Tiap Level (1 - 5)
                </h4>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Pilih level di bawah untuk menyesuaikan deskripsi capaian dan butir indikatornya:
                </p>
              </div>
            </div>

            {/* Selector Tab Level dengan warna acuan */}
            <div className="grid grid-cols-5 gap-2.5 pt-1">
              {[1, 2, 3, 4, 5].map((lvlNum) => {
                const cfg = KONFIGURASI_LEVEL[lvlNum];
                const isActive = activeLevel === lvlNum;
                return (
                  <button
                    key={lvlNum}
                    type="button"
                    onClick={() => setActiveLevel(lvlNum)}
                    className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg border text-xs sm:text-sm transition-all cursor-pointer ${
                      isActive ? cfg.activeClass : cfg.inactiveClass
                    }`}
                  >
                    <span>{cfg.label}</span>
                    {isActive && <CheckCircle2 className="size-4" />}
                  </button>
                );
              })}
            </div>

            {/* Konten Level Aktif */}
            <div className={`flex flex-col gap-4 p-5 rounded-xl border mt-1 ${configActive.containerBg}`}>
              <div className="flex items-center justify-between border-b border-border/50 pb-2.5">
                <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Form Pengaturan {configActive.label}
                </span>
                <span className="text-xs font-medium text-muted-foreground">
                  {jumlahIndikator} butir indikator terdaftar
                </span>
              </div>

              {/* Deskripsi Level */}
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={`desc-${activeLevel}`} className="text-xs font-semibold text-foreground">
                  Deskripsi Capaian Level {activeLevel}
                </Label>
                <Textarea
                  id={`desc-${activeLevel}`}
                  value={currentLevelData.deskripsi}
                  onChange={(e) => handleLevelChange(activeLevel, "deskripsi", e.target.value)}
                  rows={3}
                  className="bg-background/90 text-sm leading-relaxed"
                  placeholder={`Uraian capaian perilaku kerja pada Level ${activeLevel}...`}
                />
              </div>

              {/* Daftar Butir Indikator */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor={`indikator-${activeLevel}`} className="text-xs font-semibold text-foreground">
                    Daftar Butir Indikator Perilaku
                  </Label>
                  <span className="text-xs text-muted-foreground">
                    Tuliskan 1 butir per baris (cth: {activeLevel}.1. ...)
                  </span>
                </div>
                <Textarea
                  id={`indikator-${activeLevel}`}
                  value={currentLevelData.indikatorText}
                  onChange={(e) => handleLevelChange(activeLevel, "indikatorText", e.target.value)}
                  rows={6}
                  className="bg-background/90 font-mono text-sm leading-relaxed"
                  placeholder={`${activeLevel}.1. Butir perilaku pertama...\n${activeLevel}.2. Butir perilaku kedua...\n${activeLevel}.3. Butir perilaku ketiga...`}
                />
              </div>
            </div>
          </div>

          {error && <p className="text-xs text-destructive font-medium">{error}</p>}

          <DialogFooter className="border-t pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={pending}
              className="text-xs"
            >
              Batal
            </Button>
            <Button type="submit" disabled={pending} className="text-xs">
              {pending ? (
                <>
                  <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                  Menyimpan Perubahan...
                </>
              ) : (
                "Simpan Perubahan Master"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
