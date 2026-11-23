"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Files, Upload } from "lucide-react";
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
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export interface PesertaRingkasMassal {
  id: string;
  nip: string;
  nama: string;
  jabatanTarget: string | null;
  drhObjectKey?: string | null;
  saciObjectKey?: string | null;
}

type StatusBarisMassal = "valid" | "duplikat" | "error";

interface BarisPratinjauMassal {
  index: number;
  file: File;
  namaFileAsli: string;
  jenis: "drh" | "saci" | null;
  nipTerbaca: string | null;
  peserta: PesertaRingkasMassal | null;
  namaFileTujuan: string | null;
  status: StatusBarisMassal;
  bisaDicentang: boolean;
  keterangan: string;
}

interface HasilUploadMassal {
  berhasil: number;
  gagal: { namaFile: string; alasan: string }[];
}

const LABEL_STATUS: Record<StatusBarisMassal, string> = {
  valid: "Valid",
  duplikat: "Duplikat",
  error: "Error",
};

const VARIAN_STATUS: Record<StatusBarisMassal, "secondary" | "outline" | "destructive"> = {
  valid: "secondary",
  duplikat: "outline",
  error: "destructive",
};

const MAX_UKURAN_PDF = 100 * 1024 * 1024; // 100 MB (diselaraskan dengan Nginx & Cloudflare)

function bersihkanBagianNama(teks: string): string {
  return teks
    .replace(/[\\/:*?"<>|\r\n\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function buatNamaTujuan(
  jenis: "drh" | "saci",
  jabatanTarget: string | null | undefined,
  namaPeserta: string,
  namaJabatanDefault: string,
): string {
  const prefix = jenis === "drh" ? "DRH" : "SACI";
  const jabatan = bersihkanBagianNama(jabatanTarget?.trim() || namaJabatanDefault.trim() || "Jabatan Target");
  const nama = bersihkanBagianNama(namaPeserta.trim() || "Peserta");
  return `${prefix}_${jabatan}_${nama}.pdf`;
}

/**
 * Mengenali pola nama file: DRH_NIP.pdf atau SACI_NIP.pdf (case-insensitive).
 */
function analisisFile(
  files: File[],
  pesertaList: PesertaRingkasMassal[],
  namaJabatanDefault: string,
): BarisPratinjauMassal[] {
  const pesertaByNip = new Map(pesertaList.map((p) => [p.nip.trim(), p]));
  const kombinasiTerpakai = new Set<string>(); // `${pesertaId}:${jenis}`

  return files.map((file, idx): BarisPratinjauMassal => {
    const index = idx + 1;
    const namaAsli = file.name;
    const namaTanpaExt = namaAsli.replace(/\.pdf$/i, "").trim();

    // 1. Cek format PDF & ukuran
    if (!namaAsli.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
      return {
        index,
        file,
        namaFileAsli: namaAsli,
        jenis: null,
        nipTerbaca: null,
        peserta: null,
        namaFileTujuan: null,
        status: "error",
        bisaDicentang: false,
        keterangan: "Bukan file PDF (.pdf)",
      };
    }

    if (file.size === 0) {
      return {
        index,
        file,
        namaFileAsli: namaAsli,
        jenis: null,
        nipTerbaca: null,
        peserta: null,
        namaFileTujuan: null,
        status: "error",
        bisaDicentang: false,
        keterangan: "Ukuran file kosong (0 byte)",
      };
    }

    if (file.size > MAX_UKURAN_PDF) {
      return {
        index,
        file,
        namaFileAsli: namaAsli,
        jenis: null,
        nipTerbaca: null,
        peserta: null,
        namaFileTujuan: null,
        status: "error",
        bisaDicentang: false,
        keterangan: "Ukuran file melebihi batas maksimal 100 MB",
      };
    }

    // 2. Deteksi jenis dokumen (DRH atau SACI) dari awalan atau kata kunci di nama file
    const upper = namaTanpaExt.toUpperCase();
    let jenis: "drh" | "saci" | null = null;
    if (upper.startsWith("DRH_") || upper.startsWith("DRH-") || upper.startsWith("DRH ") || /\bDRH\b/.test(upper)) {
      jenis = "drh";
    } else if (
      upper.startsWith("SACI_") ||
      upper.startsWith("SACI-") ||
      upper.startsWith("SACI ") ||
      /\bSACI\b/.test(upper)
    ) {
      jenis = "saci";
    }

    // 3. Deteksi NIP 18 digit dari nama file (mis. DRH_197611212001121001.pdf)
    const matchNip = namaTanpaExt.match(/(\d{18})/);
    const nipTerbaca = matchNip ? matchNip[1] : null;

    if (!jenis && !nipTerbaca) {
      return {
        index,
        file,
        namaFileAsli: namaAsli,
        jenis: null,
        nipTerbaca: null,
        peserta: null,
        namaFileTujuan: null,
        status: "error",
        bisaDicentang: false,
        keterangan: "Format nama file harus DRH_NIP.pdf atau SACI_NIP.pdf",
      };
    }

    if (!jenis) {
      return {
        index,
        file,
        namaFileAsli: namaAsli,
        jenis: null,
        nipTerbaca,
        peserta: nipTerbaca ? (pesertaByNip.get(nipTerbaca) ?? null) : null,
        namaFileTujuan: null,
        status: "error",
        bisaDicentang: false,
        keterangan: "Jenis dokumen tidak dikenali — awali nama file dengan DRH_ atau SACI_",
      };
    }

    if (!nipTerbaca) {
      return {
        index,
        file,
        namaFileAsli: namaAsli,
        jenis,
        nipTerbaca: null,
        peserta: null,
        namaFileTujuan: null,
        status: "error",
        bisaDicentang: false,
        keterangan: `NIP 18 digit tidak ditemukan pada nama file (gunakan ${jenis.toUpperCase()}_NIP.pdf)`,
      };
    }

    const peserta = pesertaByNip.get(nipTerbaca) ?? null;
    if (!peserta) {
      return {
        index,
        file,
        namaFileAsli: namaAsli,
        jenis,
        nipTerbaca,
        peserta: null,
        namaFileTujuan: null,
        status: "error",
        bisaDicentang: false,
        keterangan: `NIP ${nipTerbaca} tidak terdaftar pada Target Jabatan ini`,
      };
    }

    const namaFileTujuan = buatNamaTujuan(jenis, peserta.jabatanTarget, peserta.nama, namaJabatanDefault);
    const kunciKombinasi = `${peserta.id}:${jenis}`;

    if (kombinasiTerpakai.has(kunciKombinasi)) {
      return {
        index,
        file,
        namaFileAsli: namaAsli,
        jenis,
        nipTerbaca,
        peserta,
        namaFileTujuan,
        status: "duplikat",
        bisaDicentang: false,
        keterangan: `Duplikat file ${jenis.toUpperCase()} untuk NIP ${nipTerbaca} dalam pilihan file ini`,
      };
    }

    kombinasiTerpakai.add(kunciKombinasi);

    const sudahAdaSebelumnya = jenis === "drh" ? Boolean(peserta.drhObjectKey) : Boolean(peserta.saciObjectKey);

    return {
      index,
      file,
      namaFileAsli: namaAsli,
      jenis,
      nipTerbaca,
      peserta,
      namaFileTujuan,
      status: "valid",
      bisaDicentang: true,
      keterangan: sudahAdaSebelumnya ? `Menimpa dokumen ${jenis.toUpperCase()} lama` : "Siap diunggah",
    };
  });
}

type Tahap = "pilih" | "pratinjau" | "hasil";

export function DialogUploadDokumenMassal({
  kegiatanId,
  kegiatanJabatanId,
  namaJabatanDefault,
  pesertaList,
  disabled,
}: {
  kegiatanId: string;
  kegiatanJabatanId: string;
  namaJabatanDefault: string;
  pesertaList: PesertaRingkasMassal[];
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [tahap, setTahap] = useState<Tahap>("pilih");
  const [files, setFiles] = useState<File[]>([]);
  const [baris, setBaris] = useState<BarisPratinjauMassal[]>([]);
  const [dicentang, setDicentang] = useState<Set<number>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [progresTeks, setProgresTeks] = useState<string | null>(null);
  const [hasil, setHasil] = useState<HasilUploadMassal | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [pendingUpload, setPendingUpload] = useState(false);
  const router = useRouter();

  function tutupDanReset(sudahUpload: boolean) {
    setOpen(false);
    setTahap("pilih");
    setFiles([]);
    setBaris([]);
    setDicentang(new Set());
    setError(null);
    setProgresTeks(null);
    setHasil(null);
    setResetKey((k) => k + 1);
    if (sudahUpload) router.refresh();
  }

  function buatPratinjau() {
    if (files.length === 0) {
      setError("Pilih minimal 1 file PDF terlebih dahulu");
      return;
    }
    setError(null);
    const hasilAnalisis = analisisFile(files, pesertaList, namaJabatanDefault);
    setBaris(hasilAnalisis);
    setDicentang(new Set(hasilAnalisis.filter((b) => b.bisaDicentang).map((b) => b.index)));
    setTahap("pratinjau");
  }

  const barisBisaDicentang = baris.filter((b) => b.bisaDicentang);
  const semuaTercentang =
    barisBisaDicentang.length > 0 && barisBisaDicentang.every((b) => dicentang.has(b.index));

  function toggleBaris(index: number, dipilih: boolean) {
    setDicentang((prev) => {
      const next = new Set(prev);
      if (dipilih) next.add(index);
      else next.delete(index);
      return next;
    });
  }

  function toggleSemua(dipilih: boolean) {
    setDicentang(dipilih ? new Set(barisBisaDicentang.map((b) => b.index)) : new Set());
  }

  async function jalankanUpload() {
    const terpilih = baris.filter((b) => dicentang.has(b.index) && b.peserta && b.jenis);
    if (terpilih.length === 0) return;

    setError(null);
    setPendingUpload(true);

    try {
      // Kelompokkan per peserta agar DRH + SACI milik peserta yang sama diunggah per peserta
      const perPeserta = new Map<
        string,
        { peserta: PesertaRingkasMassal; drh?: BarisPratinjauMassal; saci?: BarisPratinjauMassal }
      >();

      for (const b of terpilih) {
        if (!b.peserta || !b.jenis) continue;
        const entry = perPeserta.get(b.peserta.id) ?? { peserta: b.peserta };
        if (b.jenis === "drh") entry.drh = b;
        else entry.saci = b;
        perPeserta.set(b.peserta.id, entry);
      }

      const daftarGrup = [...perPeserta.values()];
      let berhasil = 0;
      const gagal: { namaFile: string; alasan: string }[] = [];

      for (let i = 0; i < daftarGrup.length; i++) {
        const grup = daftarGrup[i];
        const jmlFileGrup = (grup.drh ? 1 : 0) + (grup.saci ? 1 : 0);
        setProgresTeks(`Mengunggah peserta ${i + 1} / ${daftarGrup.length} (${grup.peserta.nama})...`);

        const formData = new FormData();
        if (grup.drh) formData.set("fileDrh", grup.drh.file);
        if (grup.saci) formData.set("fileSaci", grup.saci.file);

        try {
          const res = await fetch(
            `/api/peserta/${grup.peserta.id}/dokumen?kegiatanJabatanId=${kegiatanJabatanId}`,
            {
              method: "POST",
              body: formData,
            },
          );

          const data = await res.json().catch(() => null);

          if (res.ok && data?.ok) {
            berhasil += jmlFileGrup;
          } else {
            const alasan = data?.error || `Gagal mengunggah (HTTP ${res.status})`;
            if (grup.drh) gagal.push({ namaFile: grup.drh.namaFileAsli, alasan });
            if (grup.saci) gagal.push({ namaFile: grup.saci.namaFileAsli, alasan });
          }
        } catch (fetchErr) {
          const alasan = fetchErr instanceof Error ? fetchErr.message : "Koneksi terputus saat mengunggah";
          if (grup.drh) gagal.push({ namaFile: grup.drh.namaFileAsli, alasan });
          if (grup.saci) gagal.push({ namaFile: grup.saci.namaFileAsli, alasan });
        }
      }

      setProgresTeks(null);
      setHasil({ berhasil, gagal });
      setTahap("hasil");
      if (berhasil > 0) {
        toast.success(`${berhasil} dokumen berhasil diunggah`);
      }
    } finally {
      setPendingUpload(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => (v ? setOpen(true) : tutupDanReset(tahap === "hasil"))}>
      <DialogTrigger asChild>
        <Button variant="outline" disabled={disabled}>
          <Files className="size-4" /> Upload Dokumen Massal
        </Button>
      </DialogTrigger>
      {open && (
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Upload Dokumen DRH &amp; SACI Massal</DialogTitle>
            <DialogDescription>
              {tahap === "pilih" &&
                "Pilih banyak file PDF sekaligus dengan format nama DRH_NIP.pdf atau SACI_NIP.pdf untuk dicocokkan otomatis ke peserta."}
              {tahap === "pratinjau" &&
                "Periksa hasil pencocokan dokumen ke peserta sebelum benar-benar diunggah."}
              {tahap === "hasil" && "Proses unggah dokumen massal selesai."}
            </DialogDescription>
          </DialogHeader>

          {tahap === "pilih" && (
            <div className="flex flex-col gap-4">
              <div className="rounded-lg border bg-muted/30 p-3.5 text-xs text-muted-foreground space-y-1.5">
                <p className="font-medium text-foreground">Aturan Penamaan File untuk Pengenalan Otomatis:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    Dokumen DRH: <code className="font-mono text-foreground">DRH_NIP.pdf</code> (contoh:{" "}
                    <code className="font-mono">DRH_197611212001121001.pdf</code>)
                  </li>
                  <li>
                    Dokumen SACI: <code className="font-mono text-foreground">SACI_NIP.pdf</code> (contoh:{" "}
                    <code className="font-mono">SACI_197611212001121001.pdf</code>)
                  </li>
                  <li>
                    Saat disimpan, nama file akan diubah otomatis menjadi{" "}
                    <code className="font-mono text-foreground">DRH_Jabatan Target_Nama Peserta.pdf</code> dan{" "}
                    <code className="font-mono text-foreground">SACI_Jabatan Target_Nama Peserta.pdf</code>.
                  </li>
                </ul>
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="file-upload-massal">Pilih File PDF (Bisa pilih banyak sekaligus)</Label>
                <Input
                  id="file-upload-massal"
                  key={resetKey}
                  type="file"
                  accept=".pdf,application/pdf"
                  multiple
                  onChange={(e) => setFiles(e.target.files ? Array.from(e.target.files) : [])}
                />
                {files.length > 0 && (
                  <p className="text-xs text-muted-foreground">{files.length} file PDF dipilih.</p>
                )}
              </div>

              {error && <p className="text-sm text-destructive">{error}</p>}

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => tutupDanReset(false)}>
                  Batal
                </Button>
                <Button type="button" onClick={buatPratinjau} disabled={files.length === 0}>
                  Pratinjau ({files.length})
                </Button>
              </DialogFooter>
            </div>
          )}

          {tahap === "pratinjau" && (
            <div className="flex flex-col gap-4 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Badge variant="secondary">{baris.filter((b) => b.status === "valid").length} Valid</Badge>
                <Badge variant="outline">{baris.filter((b) => b.status === "duplikat").length} Duplikat</Badge>
                <Badge variant="destructive">{baris.filter((b) => b.status === "error").length} Error</Badge>
                <span className="text-muted-foreground">
                  dari {baris.length} file dipilih — centang dokumen yang ingin diunggah lalu klik Upload.
                </span>
              </div>

              <div className="max-h-80 overflow-auto rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-8 pl-4">
                        <Checkbox
                          checked={semuaTercentang}
                          onCheckedChange={(v) => toggleSemua(v === true)}
                          disabled={pendingUpload}
                        />
                      </TableHead>
                      <TableHead>File Asli</TableHead>
                      <TableHead>Jenis</TableHead>
                      <TableHead>Peserta &amp; NIP</TableHead>
                      <TableHead>Nama Otomatis</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="pr-4">Keterangan</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {baris.map((b) => (
                      <TableRow key={b.index} className={!b.bisaDicentang ? "opacity-60" : undefined}>
                        <TableCell className="pl-4">
                          {b.bisaDicentang && (
                            <Checkbox
                              checked={dicentang.has(b.index)}
                              onCheckedChange={(v) => toggleBaris(b.index, v === true)}
                              disabled={pendingUpload}
                            />
                          )}
                        </TableCell>
                        <TableCell className="font-mono text-xs max-w-[160px] truncate" title={b.namaFileAsli}>
                          {b.namaFileAsli}
                        </TableCell>
                        <TableCell>
                          {b.jenis ? (
                            <Badge variant="outline" className="text-[11px] uppercase">
                              {b.jenis}
                            </Badge>
                          ) : (
                            "-"
                          )}
                        </TableCell>
                        <TableCell className="text-xs">
                          {b.peserta ? (
                            <div className="flex flex-col">
                              <span className="font-medium">{b.peserta.nama}</span>
                              <span className="font-mono text-[11px] text-muted-foreground">{b.peserta.nip}</span>
                            </div>
                          ) : (
                            <span className="font-mono text-muted-foreground">{b.nipTerbaca ?? "-"}</span>
                          )}
                        </TableCell>
                        <TableCell className="font-mono text-[11px] max-w-[180px] truncate" title={b.namaFileTujuan ?? undefined}>
                          {b.namaFileTujuan ?? "-"}
                        </TableCell>
                        <TableCell>
                          <Badge variant={VARIAN_STATUS[b.status]}>{LABEL_STATUS[b.status]}</Badge>
                        </TableCell>
                        <TableCell className="pr-4 text-xs text-muted-foreground">{b.keterangan}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {progresTeks && <p className="text-xs font-medium text-primary">{progresTeks}</p>}
              {error && <p className="text-sm text-destructive">{error}</p>}

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setTahap("pilih")}
                  disabled={pendingUpload}
                >
                  Kembali
                </Button>
                <Button
                  type="button"
                  onClick={jalankanUpload}
                  disabled={pendingUpload || dicentang.size === 0}
                >
                  <Upload className="size-4" />
                  {pendingUpload ? "Mengunggah..." : `Oke, Upload (${dicentang.size})`}
                </Button>
              </DialogFooter>
            </div>
          )}

          {tahap === "hasil" && hasil && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-2 rounded-lg border bg-muted/30 p-4 text-sm">
                <CheckCircle2 className="size-5 text-emerald-600 shrink-0" />
                <span>
                  Berhasil mengunggah <strong>{hasil.berhasil}</strong> dokumen peserta.
                </span>
              </div>

              {hasil.gagal.length > 0 && (
                <div className="flex flex-col gap-2">
                  <p className="text-xs font-medium text-destructive">
                    {hasil.gagal.length} dokumen gagal diunggah:
                  </p>
                  <div className="max-h-48 overflow-auto rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="pl-4">File</TableHead>
                          <TableHead className="pr-4">Alasan</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {hasil.gagal.map((g, idx) => (
                          <TableRow key={idx}>
                            <TableCell className="pl-4 font-mono text-xs">{g.namaFile}</TableCell>
                            <TableCell className="pr-4 text-xs text-destructive">{g.alasan}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}

              <DialogFooter>
                <Button type="button" onClick={() => tutupDanReset(true)}>
                  Selesai
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      )}
    </Dialog>
  );
}
