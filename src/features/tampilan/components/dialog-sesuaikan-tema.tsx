"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Palette, RotateCcw } from "lucide-react";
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
import { Label } from "@/components/ui/label";
import {
  PRESET_WARNA_INSTANSI,
  hitungForeground,
  type PaletKustom,
  type Tema,
} from "@/features/tampilan/katalog";
import { simpanPaletTema } from "@/features/tampilan/actions";

interface Props {
  tema: Tema;
  paletAwal?: PaletKustom;
  sedangAktif: boolean;
}

const DEFAULT_PALET_FALLBACK: PaletKustom = {
  primary: "#0284c7",
  secondary: "#e0f2fe",
  sidebar: "#f8fafc",
};

export function DialogSesuaikanTema({ tema, paletAwal, sedangAktif }: Props) {
  const [open, setOpen] = useState(false);
  const [primary, setPrimary] = useState(paletAwal?.primary ?? DEFAULT_PALET_FALLBACK.primary);
  const [secondary, setSecondary] = useState(paletAwal?.secondary ?? DEFAULT_PALET_FALLBACK.secondary);
  const [sidebar, setSidebar] = useState(paletAwal?.sidebar ?? DEFAULT_PALET_FALLBACK.sidebar);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function bukaDialog(buka: boolean) {
    if (buka) {
      setPrimary(paletAwal?.primary ?? DEFAULT_PALET_FALLBACK.primary);
      setSecondary(paletAwal?.secondary ?? DEFAULT_PALET_FALLBACK.secondary);
      setSidebar(paletAwal?.sidebar ?? DEFAULT_PALET_FALLBACK.sidebar);
    }
    setOpen(buka);
  }

  function pilihPreset(p: PaletKustom) {
    setPrimary(p.primary);
    setSecondary(p.secondary);
    setSidebar(p.sidebar);
  }

  function simpan(terapkan: boolean) {
    startTransition(async () => {
      const hasil = await simpanPaletTema(
        tema.id,
        { primary, secondary, sidebar },
        terapkan || sedangAktif,
      );
      if (!hasil.ok) {
        toast.error("Gagal menyimpan palet warna", { description: hasil.error });
        return;
      }
      toast.success(
        terapkan || sedangAktif
          ? `Palet warna "${tema.nama}" berhasil disimpan & diterapkan ke sistem`
          : `Palet warna "${tema.nama}" berhasil disimpan`,
      );
      setOpen(false);
      router.refresh();
    });
  }

  function resetDefault() {
    startTransition(async () => {
      const hasil = await simpanPaletTema(tema.id, null, sedangAktif);
      if (!hasil.ok) {
        toast.error("Gagal mereset palet", { description: hasil.error });
        return;
      }
      toast.success(`Palet warna "${tema.nama}" dikembalikan ke bawaan`);
      setOpen(false);
      router.refresh();
    });
  }

  const fgPrimary = hitungForeground(primary);
  const fgSecondary = hitungForeground(secondary);
  const fgSidebar = hitungForeground(sidebar);

  return (
    <Dialog open={open} onOpenChange={bukaDialog}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5" title="Sesuaikan kombinasi warna tema">
          <Palette className="size-4" />
          <span>Sesuaikan</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Palette className="size-5 text-primary" />
            <span>Sesuaikan Palet: {tema.nama}</span>
          </DialogTitle>
          <DialogDescription>
            Ubah warna utama, aksen, dan navigasi tema ini agar sesuai dengan identitas instansi Anda.
            Perubahan berlaku untuk seluruh sistem.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-5 py-2">
          {/* Pratinjau Interaktif */}
          <div className="flex flex-col gap-2">
            <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Pratinjau Tampilan
            </Label>
            <div className="flex rounded-lg border overflow-hidden shadow-xs text-xs">
              {/* Simulasi Sidebar */}
              <div
                className="w-1/3 p-3 flex flex-col justify-between border-r"
                style={{ backgroundColor: sidebar, color: fgSidebar }}
              >
                <div className="space-y-1.5">
                  <div className="font-semibold text-xs truncate">Instansi App</div>
                  <div
                    className="px-2 py-1 rounded text-[11px] font-medium"
                    style={{ backgroundColor: secondary, color: fgSecondary }}
                  >
                    Menu Aktif
                  </div>
                  <div className="px-2 py-1 text-[11px] opacity-75">Kegiatan</div>
                  <div className="px-2 py-1 text-[11px] opacity-75">Peserta</div>
                </div>
                <div className="text-[10px] opacity-60">Sidebar</div>
              </div>

              {/* Simulasi Main Area */}
              <div className="w-2/3 p-3 bg-card text-card-foreground flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="font-medium text-xs">Kartu Penilaian JPT</div>
                  <p className="text-[11px] text-muted-foreground leading-snug">
                    Contoh tombol & elemen dengan palet baru Anda.
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      className="px-2.5 py-1 rounded text-[11px] font-medium shadow-xs"
                      style={{ backgroundColor: primary, color: fgPrimary }}
                    >
                      Tombol Utama
                    </button>
                    <span
                      className="px-2 py-0.5 rounded text-[10px] font-medium"
                      style={{ backgroundColor: secondary, color: fgSecondary }}
                    >
                      Badge Aksen
                    </span>
                  </div>
                </div>
                <div className="text-[10px] text-muted-foreground">Area Konten Utama</div>
              </div>
            </div>
          </div>

          {/* Preset Cepat Instansi */}
          <div className="flex flex-col gap-2">
            <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Pilihan Cepat Warna Instansi
            </Label>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {PRESET_WARNA_INSTANSI.map((item) => (
                <button
                  key={item.nama}
                  type="button"
                  onClick={() => pilihPreset(item.palet)}
                  className="flex items-center gap-1.5 rounded-md border p-1.5 text-left text-xs hover:bg-muted/60 transition-colors"
                >
                  <span
                    className="size-3.5 shrink-0 rounded-full border shadow-xs"
                    style={{ backgroundColor: item.palet.primary }}
                  />
                  <span className="truncate text-[11px] font-medium">{item.nama}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Input Warna Custom */}
          <div className="grid gap-3 sm:grid-cols-3">
            {/* Primary */}
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-medium">Warna Utama (Primary)</Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={primary}
                  onChange={(e) => setPrimary(e.target.value)}
                  className="size-8 cursor-pointer rounded border p-0.5 bg-background shrink-0"
                />
                <Input
                  type="text"
                  value={primary}
                  onChange={(e) => setPrimary(e.target.value)}
                  className="h-8 text-xs font-mono"
                  placeholder="#0284c7"
                />
              </div>
              <span className="text-[10px] text-muted-foreground">Tombol, brand, ring</span>
            </div>

            {/* Secondary / Accent */}
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-medium">Warna Aksen / Sekunder</Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={secondary}
                  onChange={(e) => setSecondary(e.target.value)}
                  className="size-8 cursor-pointer rounded border p-0.5 bg-background shrink-0"
                />
                <Input
                  type="text"
                  value={secondary}
                  onChange={(e) => setSecondary(e.target.value)}
                  className="h-8 text-xs font-mono"
                  placeholder="#e0f2fe"
                />
              </div>
              <span className="text-[10px] text-muted-foreground">Badge, hover, sorotan</span>
            </div>

            {/* Sidebar */}
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-medium">Warna Sidebar</Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={sidebar}
                  onChange={(e) => setSidebar(e.target.value)}
                  className="size-8 cursor-pointer rounded border p-0.5 bg-background shrink-0"
                />
                <Input
                  type="text"
                  value={sidebar}
                  onChange={(e) => setSidebar(e.target.value)}
                  className="h-8 text-xs font-mono"
                  placeholder="#f8fafc"
                />
              </div>
              <span className="text-[10px] text-muted-foreground">Latar panel samping</span>
            </div>
          </div>
        </div>

        <DialogFooter className="flex-col sm:flex-row sm:justify-between gap-2 pt-2">
          {paletAwal ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={resetDefault}
              disabled={pending}
              className="text-muted-foreground hover:text-destructive gap-1 self-start sm:self-auto"
            >
              <RotateCcw className="size-3.5" />
              <span>Reset ke Bawaan</span>
            </Button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2 self-end">
            <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)} disabled={pending}>
              Batal
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => simpan(true)}
              disabled={pending}
              className="gap-1.5"
            >
              <Check className="size-4" />
              <span>{pending ? "Menyimpan..." : "Simpan & Terapkan"}</span>
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

