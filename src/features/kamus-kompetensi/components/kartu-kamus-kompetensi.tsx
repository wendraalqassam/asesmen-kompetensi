"use client";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BadgeKategoriKompetensi } from "@/features/master/components/badge-kategori-kompetensi";
import { DialogEditKamus } from "@/features/kamus-kompetensi/components/dialog-edit-kamus";
import type { KategoriKompetensi } from "@/generated/prisma/client";

interface Props {
  kompetensi: {
    id: number;
    kode: string;
    nama: string;
    kategori: KategoriKompetensi;
    definisi: string | null;
    levels: {
      id: number;
      level: number;
      namaLevel: string | null;
      deskripsi: string;
      indikator: string[];
    }[];
  };
  isAdmin: boolean;
}

export function KartuKamusKompetensi({ kompetensi, isAdmin }: Props) {
  const levelsUrut = [...kompetensi.levels].sort((a, b) => a.level - b.level);

  return (
    <Card className="overflow-hidden border transition-shadow hover:shadow-sm">
      <CardHeader className="bg-muted/30 pb-4 border-b">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-primary/10 text-primary border border-primary/20">
              {kompetensi.kode}
            </span>
            <h3 className="text-lg font-semibold tracking-tight text-foreground">{kompetensi.nama}</h3>
            <BadgeKategoriKompetensi kategori={kompetensi.kategori} />
          </div>
          {isAdmin && <DialogEditKamus kompetensi={kompetensi} />}
        </div>

        {kompetensi.definisi && (
          <div className="mt-3 rounded-md bg-background/80 p-3 text-sm text-muted-foreground border">
            <span className="font-semibold text-foreground mr-1.5">Definisi:</span>
            {kompetensi.definisi}
          </div>
        )}
      </CardHeader>

      <CardContent className="p-4 sm:p-5">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Standar Level & Indikator Perilaku
            </span>
          </div>

          <Tabs defaultValue="1" className="w-full">
            <TabsList className="grid w-full grid-cols-5 h-9 bg-muted/60">
              {[1, 2, 3, 4, 5].map((lvl) => (
                <TabsTrigger
                  key={lvl}
                  value={String(lvl)}
                  className="text-xs font-medium data-[state=active]:font-semibold"
                >
                  Level {lvl}
                </TabsTrigger>
              ))}
            </TabsList>

            {[1, 2, 3, 4, 5].map((lvlNum) => {
              const dataLevel = levelsUrut.find((l) => l.level === lvlNum);
              return (
                <TabsContent key={lvlNum} value={String(lvlNum)} className="pt-3 focus-visible:outline-none">
                  {dataLevel ? (
                    <div className="flex flex-col gap-3 rounded-lg border bg-muted/20 p-4">
                      {dataLevel.namaLevel && (
                        <div className="flex items-start gap-2">
                          <Badge variant="outline" className="text-xs font-mono shrink-0 mt-0.5">
                            Lvl {lvlNum}
                          </Badge>
                          <h4 className="text-sm font-semibold text-foreground leading-snug">
                            {dataLevel.namaLevel}
                          </h4>
                        </div>
                      )}

                      {dataLevel.deskripsi && (
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {dataLevel.deskripsi}
                        </p>
                      )}

                      {dataLevel.indikator.length > 0 && (
                        <div className="mt-1 flex flex-col gap-1.5 border-t border-border/60 pt-3">
                          <span className="text-[11px] font-semibold text-foreground/80">
                            Indikator Perilaku:
                          </span>
                          <ul className="flex flex-col gap-1.5 pl-4 list-disc text-xs text-foreground/90">
                            {dataLevel.indikator.map((ind, idx) => (
                              <li key={idx} className="leading-relaxed">
                                {ind}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-lg border border-dashed p-6 text-center text-xs text-muted-foreground">
                      Belum ada deskripsi indikator untuk Level {lvlNum}.
                    </div>
                  )}
                </TabsContent>
              );
            })}
          </Tabs>
        </div>
      </CardContent>
    </Card>
  );
}

