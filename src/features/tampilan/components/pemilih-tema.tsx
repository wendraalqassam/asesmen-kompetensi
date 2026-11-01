"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { PaletKustom, Tema } from "@/features/tampilan/katalog";
import { terapkanTema } from "@/features/tampilan/actions";
import { DialogSesuaikanTema } from "@/features/tampilan/components/dialog-sesuaikan-tema";

export function PemilihTema({
  katalog,
  temaAktif,
  kustomPerTema = {},
}: {
  katalog: Tema[];
  temaAktif: string;
  kustomPerTema?: Record<string, PaletKustom>;
}) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function pilih(id: string) {
    startTransition(async () => {
      const hasil = await terapkanTema(id);
      if (hasil && !hasil.ok) {
        toast.error("Gagal menerapkan tema", { description: hasil.error });
        return;
      }
      toast.success("Tema antarmuka berhasil diubah untuk seluruh sistem");
      router.refresh();
    });
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {katalog.map((tema) => {
        const aktif = tema.id === temaAktif;
        const paletKustom = kustomPerTema[tema.id];
        const swatchTampil = paletKustom
          ? [paletKustom.sidebar, paletKustom.primary, paletKustom.secondary]
          : tema.swatch;

        return (
          <Card key={tema.id} className={cn(aktif && "ring-2 ring-ring")}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex gap-1.5" aria-hidden>
                  {swatchTampil.map((warna, i) => (
                    <span
                      key={i}
                      className="size-6 rounded-full border shadow-xs"
                      style={{ backgroundColor: warna }}
                    />
                  ))}
                </div>
                {paletKustom && (
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-5 text-muted-foreground">
                    Disesuaikan
                  </Badge>
                )}
              </div>
              <CardTitle className="mt-2">{tema.nama}</CardTitle>
              <CardDescription>{tema.deskripsi}</CardDescription>
            </CardHeader>
            <CardContent className="flex-1" />
            <CardFooter>
              <div className="flex w-full items-center gap-2">
                <Button
                  className="flex-1"
                  variant={aktif ? "secondary" : "default"}
                  disabled={aktif || pending}
                  onClick={() => pilih(tema.id)}
                >
                  {aktif ? (
                    <>
                      <Check className="size-4" /> Tema Aktif
                    </>
                  ) : (
                    "Terapkan"
                  )}
                </Button>
                <DialogSesuaikanTema
                  tema={tema}
                  paletAwal={paletKustom}
                  sedangAktif={aktif}
                />
              </div>
            </CardFooter>
          </Card>
        );
      })}
    </div>
  );
}
