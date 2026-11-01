"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, CheckCircle2, ChevronLeft, ChevronRight, Clock, FileEdit, Save } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EditorWysiwyg } from "@/components/shared/editor-wysiwyg";
import { simpanPenilaianAction, submitPenilaianAction } from "@/features/penilaian/actions";
import { cn } from "@/lib/utils";

export interface KompetensiItem {
  id: number;
  kode: string;
  nama: string;
}

export interface OpsiNilaiItem {
  id: string;
  label: string;
  skor: number;
  kompetensiId: number;
}

export interface PenilaianItem {
  kompetensiId: number;
  evidence: string | null;
  indikator: string | null;
  skalaNilaiOpsiId: string | null;
  skor: string | number;
  status: "draft" | "submitted";
}

interface Props {
  penugasanId: string;
  bisaInput: boolean;
  kompetensiList: KompetensiItem[];
  penilaianExisting: PenilaianItem[];
  opsiNilaiSemua: OpsiNilaiItem[];
}

export function FormPenilaianTabs({
  penugasanId,
  bisaInput,
  kompetensiList,
  penilaianExisting,
  opsiNilaiSemua,
}: Props) {
  const router = useRouter();
  const [tabAktif, setTabAktif] = useState<string>(kompetensiList[0]?.id.toString() ?? "");

  // State local penilaian agar perpindahan tab & submit terasa responsif seketika
  const [dataPenilaian, setDataPenilaian] = useState<Map<number, PenilaianItem>>(() => {
    return new Map(penilaianExisting.map((p) => [p.kompetensiId, p]));
  });

  const sudahSubmit = useMemo(() => {
    return Array.from(dataPenilaian.values()).some((p) => p.status === "submitted");
  }, [dataPenilaian]);

  const jumlahDinilai = useMemo(() => {
    return Array.from(dataPenilaian.values()).filter((p) => p.skalaNilaiOpsiId).length;
  }, [dataPenilaian]);

  const semuaLengkap = kompetensiList.length > 0 && jumlahDinilai === kompetensiList.length;

  const [pendingSubmit, startTransitionSubmit] = useTransition();

  function handleSubmit() {
    startTransitionSubmit(async () => {
      const hasil = await submitPenilaianAction(penugasanId);
      if (hasil.ok) {
        toast.success("Penilaian berhasil disubmit!");
        router.refresh();
      } else {
        toast.error(hasil.error);
      }
    });
  }

  const indexTabAktif = kompetensiList.findIndex((k) => k.id.toString() === tabAktif);

  function pindahTab(arah: "prev" | "next") {
    if (arah === "prev" && indexTabAktif > 0) {
      setTabAktif(kompetensiList[indexTabAktif - 1].id.toString());
    } else if (arah === "next" && indexTabAktif < kompetensiList.length - 1) {
      setTabAktif(kompetensiList[indexTabAktif + 1].id.toString());
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Tabs value={tabAktif} onValueChange={setTabAktif} className="w-full flex flex-col gap-4">
        {/* Horizontal Tabs Bar */}
        <div className="overflow-x-auto pb-1 scrollbar-thin">
          <TabsList variant="default" className="inline-flex h-auto w-max max-w-none gap-1.5 p-1.5 bg-muted/70 border">
            {kompetensiList.map((k, idx) => {
              const p = dataPenilaian.get(k.id);
              const isFilled = Boolean(p && p.skalaNilaiOpsiId);
              const isSubmitted = p?.status === "submitted";

              return (
                <TabsTrigger
                  key={k.id}
                  value={k.id.toString()}
                  className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md data-[state=active]:bg-background data-[state=active]:shadow-sm transition-all whitespace-nowrap"
                >
                  <span className="font-mono text-[11px] opacity-60">{idx + 1}.</span>
                  <span className="font-medium">{k.nama}</span>
                  {isSubmitted ? (
                    <Badge variant="default" className="size-4 p-0 flex items-center justify-center rounded-full bg-emerald-600 hover:bg-emerald-600 text-white">
                      <Check className="size-2.5 stroke-[3]" />
                    </Badge>
                  ) : isFilled ? (
                    <Badge variant="secondary" className="size-2.5 p-0 rounded-full bg-primary" />
                  ) : (
                    <span className="size-2 rounded-full border border-muted-foreground/40" />
                  )}
                </TabsTrigger>
              );
            })}
          </TabsList>
        </div>

        {/* Tab Content for each Competency */}
        {kompetensiList.map((k) => {
          const p = dataPenilaian.get(k.id);
          const opsiKompetensi = opsiNilaiSemua.filter((o) => o.kompetensiId === k.id);

          return (
            <TabsContent key={k.id} value={k.id.toString()} className="mt-0 focus-visible:outline-none">
              <FormKompetensiPane
                penugasanId={penugasanId}
                kompetensi={k}
                opsiNilai={opsiKompetensi}
                penilaian={p}
                bisaInput={bisaInput && !sudahSubmit}
                sudahSubmit={sudahSubmit}
                onSaved={(updated) => {
                  setDataPenilaian((prev) => {
                    const next = new Map(prev);
                    next.set(k.id, updated);
                    return next;
                  });
                }}
                adaPrev={indexTabAktif > 0}
                adaNext={indexTabAktif < kompetensiList.length - 1}
                onPrev={() => pindahTab("prev")}
                onNext={() => pindahTab("next")}
              />
            </TabsContent>
          );
        })}
      </Tabs>

      {/* Selesaikan Penilaian Card */}
      <Card className="border-t-2 border-t-primary/20">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center justify-between">
            <span>Status Pengisian Penilaian</span>
            <span className="text-sm font-normal text-muted-foreground">
              {jumlahDinilai} dari {kompetensiList.length} kompetensi dinilai
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {/* Progress Bar */}
          <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
            <div
              className={cn(
                "h-full transition-all duration-300",
                semuaLengkap ? "bg-emerald-600" : "bg-primary",
              )}
              style={{
                width: `${kompetensiList.length > 0 ? (jumlahDinilai / kompetensiList.length) * 100 : 0}%`,
              }}
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
            <div>
              {sudahSubmit ? (
                <p className="text-sm font-medium text-emerald-600 flex items-center gap-1.5">
                  <CheckCircle2 className="size-4" /> Penilaian ini sudah disubmit dan terkunci.
                </p>
              ) : !bisaInput ? (
                <p className="text-sm text-amber-600">
                  Target Jabatan belum berstatus Berlangsung — penilaian belum dapat disubmit.
                </p>
              ) : semuaLengkap ? (
                <p className="text-sm text-emerald-600 font-medium">
                  Seluruh kompetensi telah dinilai. Anda dapat men-submit penilaian sekarang.
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Lengkapi seluruh {kompetensiList.length} kompetensi untuk mengaktifkan tombol submit.
                </p>
              )}
            </div>

            {!sudahSubmit && (
              <Button
                onClick={handleSubmit}
                disabled={pendingSubmit || !semuaLengkap || !bisaInput}
                size="lg"
                className="gap-2 shrink-0"
              >
                {pendingSubmit ? "Mengirim..." : "Submit Penilaian"}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function FormKompetensiPane({
  penugasanId,
  kompetensi,
  opsiNilai,
  penilaian,
  bisaInput,
  sudahSubmit,
  onSaved,
  adaPrev,
  adaNext,
  onPrev,
  onNext,
}: {
  penugasanId: string;
  kompetensi: KompetensiItem;
  opsiNilai: OpsiNilaiItem[];
  penilaian?: PenilaianItem;
  bisaInput: boolean;
  sudahSubmit: boolean;
  onSaved: (item: PenilaianItem) => void;
  adaPrev: boolean;
  adaNext: boolean;
  onPrev: () => void;
  onNext: () => void;
}) {
  const [evidence, setEvidence] = useState(penilaian?.evidence ?? "");
  const [indikator, setIndikator] = useState(penilaian?.indikator ?? "");
  const [nilaiId, setNilaiId] = useState(penilaian?.skalaNilaiOpsiId ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const terkunci = sudahSubmit || !bisaInput;
  const statusAktif = penilaian?.status ?? "belum";
  const skorAktif = penilaian?.skor?.toString() ?? null;

  function simpan(lanjutKeNext = false) {
    setError(null);
    if (!nilaiId) {
      setError("Pilih salah satu skala nilai terlebih dahulu");
      return;
    }
    if (!indikator.trim()) {
      setError("Indikator perilaku wajib diisi");
      return;
    }

    startTransition(async () => {
      const hasil = await simpanPenilaianAction({
        penugasanId,
        kompetensiId: kompetensi.id,
        evidence,
        indikator,
        skalaNilaiOpsiId: nilaiId,
      });

      if (!hasil.ok) {
        setError(hasil.error);
        toast.error(hasil.error);
        return;
      }

      const opsiTerpilih = opsiNilai.find((o) => o.id === nilaiId);
      const skorBaru = opsiTerpilih ? opsiTerpilih.skor.toString() : "0";

      onSaved({
        kompetensiId: kompetensi.id,
        evidence,
        indikator,
        skalaNilaiOpsiId: nilaiId,
        skor: skorBaru,
        status: "draft",
      });

      toast.success(`Penilaian ${kompetensi.nama} tersimpan`);
      router.refresh();

      if (lanjutKeNext && adaNext) {
        onNext();
      }
    });
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-4 border-b">
        <div>
          <CardTitle className="text-lg">{kompetensi.nama}</CardTitle>
          <span className="font-mono text-xs text-muted-foreground">{kompetensi.kode}</span>
        </div>
        <div className="flex items-center gap-2">
          {skorAktif && (
            <span className="font-mono text-xs font-medium px-2 py-1 bg-muted rounded border">
              Skor: {skorAktif}
            </span>
          )}
          <Badge
            variant={
              statusAktif === "submitted" ? "default" : statusAktif === "draft" ? "secondary" : "outline"
            }
            className="gap-1 text-xs"
          >
            {statusAktif === "submitted" && <CheckCircle2 className="size-3" />}
            {statusAktif === "draft" && <FileEdit className="size-3" />}
            {statusAktif === "belum" && <Clock className="size-3" />}
            {statusAktif === "submitted" ? "Tersubmit" : statusAktif === "draft" ? "Draf" : "Belum dinilai"}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-5 pt-5">
        {/* Evidence Wysiwyg */}
        <div className="flex flex-col gap-2">
          <Label className="font-semibold">Evidence yang Diamati</Label>
          <EditorWysiwyg
            value={evidence}
            onChange={setEvidence}
            disabled={terkunci}
            placeholder="Tulis narasi bebas mengenai perilaku atau bukti yang diamati pada simulasi ini..."
          />
        </div>

        {/* Indikator Input */}
        <div className="flex flex-col gap-2">
          <Label className="font-semibold">Indikator Perilaku</Label>
          <Input
            value={indikator}
            onChange={(e) => setIndikator(e.target.value)}
            disabled={terkunci}
            placeholder="Contoh: Menunjukkan kejujuran dan kepatuhan pada aturan kerja..."
            className="w-full"
          />
        </div>

        {/* Pilihan Nilai */}
        <div className="flex flex-col gap-2">
          <Label className="font-semibold">Skor Kompetensi</Label>
          <Select value={nilaiId} onValueChange={setNilaiId} disabled={terkunci}>
            <SelectTrigger className="w-full sm:w-80">
              <SelectValue placeholder="Pilih tingkat capaian / skala nilai" />
            </SelectTrigger>
            <SelectContent>
              {opsiNilai.map((o) => (
                <SelectItem key={o.id} value={o.id}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {error && <p className="text-sm font-medium text-destructive">{error}</p>}

        {/* Footer Navigasi & Simpan */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t mt-2">
          <div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onPrev}
              disabled={!adaPrev}
              className="gap-1.5"
            >
              <ChevronLeft className="size-4" />
              <span>Sebelumnya</span>
            </Button>
          </div>

          <div className="flex items-center gap-2">
            {!terkunci && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => simpan(false)}
                  disabled={pending}
                  className="gap-1.5"
                >
                  <Save className="size-4" />
                  <span>{pending ? "Menyimpan..." : "Simpan Draf"}</span>
                </Button>

                {adaNext && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => simpan(true)}
                    disabled={pending}
                    className="gap-1.5"
                  >
                    <span>Simpan & Lanjut</span>
                    <ChevronRight className="size-4" />
                  </Button>
                )}
              </>
            )}

            {terkunci && adaNext && (
              <Button type="button" size="sm" variant="outline" onClick={onNext} className="gap-1.5">
                <span>Selanjutnya</span>
                <ChevronRight className="size-4" />
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

