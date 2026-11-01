"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EditorWysiwyg } from "@/components/shared/editor-wysiwyg";
import { simpanPenilaianAction } from "@/features/penilaian/actions";

interface OpsiNilai {
  id: string;
  label: string;
  skor: number;
}

interface Props {
  penugasanId: string;
  kompetensiId: number;
  namaKompetensi: string;
  /** Opsi Skala Nilai yang dipetakan ke kompetensi ini pada kegiatan ini. */
  opsiNilai: OpsiNilai[];
  evidenceAwal: string;
  indikatorAwal: string;
  nilaiTerpilihAwal: string | null;
  statusAwal: "belum" | "draft" | "submitted";
  skorAwal: string | null;
  /** Target Jabatan sudah berstatus "berlangsung" — di luar itu, input dikunci walau belum submitted. */
  bisaInput: boolean;
}

const LABEL_STATUS = { belum: "Belum dinilai", draft: "Draf", submitted: "Tersubmit" } as const;
const VARIAN_STATUS = { belum: "outline", draft: "secondary", submitted: "default" } as const;

export function KartuPenilaianKompetensi({
  penugasanId,
  kompetensiId,
  namaKompetensi,
  opsiNilai,
  evidenceAwal,
  indikatorAwal,
  nilaiTerpilihAwal,
  statusAwal,
  skorAwal,
  bisaInput,
}: Props) {
  const [evidence, setEvidence] = useState(evidenceAwal);
  const [indikator, setIndikator] = useState(indikatorAwal);
  const [nilaiId, setNilaiId] = useState(nilaiTerpilihAwal ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const terkunci = statusAwal === "submitted" || !bisaInput;

  function simpan() {
    setError(null);
    if (!nilaiId) {
      setError("Pilih salah satu nilai terlebih dahulu");
      return;
    }
    if (!indikator.trim()) {
      setError("Indikator wajib diisi");
      return;
    }
    startTransition(async () => {
      const hasil = await simpanPenilaianAction({
        penugasanId,
        kompetensiId,
        evidence,
        indikator,
        skalaNilaiOpsiId: nilaiId,
      });
      if (!hasil.ok) {
        setError(hasil.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">{namaKompetensi}</CardTitle>
        <div className="flex items-center gap-2">
          {skorAwal && <span className="font-mono text-sm text-muted-foreground">Skor: {skorAwal}</span>}
          <Badge variant={VARIAN_STATUS[statusAwal]}>{LABEL_STATUS[statusAwal]}</Badge>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label>Evidence yang Diamati</Label>
          <EditorWysiwyg
            value={evidence}
            onChange={setEvidence}
            disabled={terkunci}
            placeholder="Tulis narasi bebas mengenai perilaku yang diamati..."
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label>Indikator</Label>
          <Input
            value={indikator}
            onChange={(e) => setIndikator(e.target.value)}
            disabled={terkunci}
            placeholder="Indikator perilaku yang jadi dasar nilai"
            className="w-full sm:w-64"
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label>Nilai</Label>
          <Select value={nilaiId} onValueChange={setNilaiId} disabled={terkunci}>
            <SelectTrigger className="w-full sm:w-64">
              <SelectValue placeholder="Pilih nilai" />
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

        {error && <p className="text-sm text-destructive">{error}</p>}

        {!terkunci && (
          <Button onClick={simpan} disabled={pending} className="self-start">
            {pending ? "Menyimpan..." : "Simpan Penilaian"}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
