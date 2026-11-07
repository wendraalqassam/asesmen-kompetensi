"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Briefcase,
  Building,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileEdit,
  FileText,
  GraduationCap,
  Save,
  ShieldCheck,
  User,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EditorWysiwyg } from "@/components/shared/editor-wysiwyg";
import { TableEmptyState } from "@/components/shared/table-empty-state";
import { Breadcrumb } from "@/components/shared/breadcrumb";
import { BadgeStatusKegiatan } from "@/features/kegiatan/components/badge-status-kegiatan";
import { simpanPenilaianAction, submitPenilaianAction } from "@/features/penilaian/actions";
import { cn } from "@/lib/utils";
import type { DetailMetodePenilaian } from "@/features/penilaian/queries";

interface Props {
  kegiatanPeserta: {
    id: string;
    noUrut: number | null;
    peserta: {
      id: string;
      nama: string;
      nip: string;
      jabatanSaatIni: string | null;
      jabatanTarget: string | null;
      unitKerja: string | null;
      unitOrganisasiInduk: string | null;
      pangkatGolongan: string | null;
      pendidikanTerakhir: string | null;
      jenisKelamin: string | null;
      instansi: string | null;
      drhObjectKey: string | null;
      drhNamaFile: string | null;
      saciObjectKey: string | null;
      saciNamaFile: string | null;
    };
    kegiatanJabatan: {
      id: string;
      namaJabatan: string;
      levelStandar: number | null;
      status: string;
      kegiatanId: string;
      kegiatan: { id: string; judul: string; tujuan?: string | null };
    };
  };
  metodeList: DetailMetodePenilaian[];
  bisaInput: boolean;
  metodeAwalId?: number;
}

const VARIAN_STATUS = {
  belum: "outline",
  draft: "secondary",
  selesai: "default",
} as const;

const LABEL_STATUS = {
  belum: "Belum Dinilai",
  draft: "Draf",
  selesai: "Selesai",
} as const;

export function FormPenilaianPesertaTabs({
  kegiatanPeserta,
  metodeList,
  bisaInput,
  metodeAwalId,
}: Props) {
  const router = useRouter();

  // Tab aktif: prioritaskan metodeAwalId bila ada, atau "profil"
  const defaultTab =
    metodeAwalId && metodeList.some((m) => m.metode.id === metodeAwalId)
      ? metodeAwalId.toString()
      : "profil";

  const [tabMetodeAktif, setTabMetodeAktif] = useState<string>(defaultTab);
  const [revisiMetodeIds, setRevisiMetodeIds] = useState<Set<number>>(new Set());

  if (metodeList.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        <Breadcrumb
          items={[
            { label: "Penilaian Saya", href: "/penilaian" },
            {
              label: kegiatanPeserta.kegiatanJabatan.kegiatan.judul,
              href: `/penilaian/kegiatan/${kegiatanPeserta.kegiatanJabatan.kegiatanId}`,
            },
            { label: kegiatanPeserta.peserta.nama },
          ]}
        />
        <Card>
          <CardContent className="pt-6">
            <TableEmptyState icon={Clock}>
              Tidak ada metode simulasi yang ditugaskan kepada Anda untuk peserta ini.
            </TableEmptyState>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumb
        items={[
          { label: "Penilaian Saya", href: "/penilaian" },
          {
            label: kegiatanPeserta.kegiatanJabatan.kegiatan.judul,
            href: `/penilaian/kegiatan/${kegiatanPeserta.kegiatanJabatan.kegiatanId}`,
          },
          { label: kegiatanPeserta.peserta.nama },
        ]}
      />

      {!bisaInput && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
          {kegiatanPeserta.kegiatanJabatan.status === "final"
            ? "Target Jabatan ini sudah Final — penilaian telah dikunci permanen dan tidak dapat diubah."
            : kegiatanPeserta.kegiatanJabatan.status === "review"
              ? "Target Jabatan ini sedang dalam tahap Review — penilaian asesor telah ditutup dan tidak dapat diubah atau disubmit lagi."
              : 'Penilaian belum bisa diisi — Target Jabatan belum berstatus "Berlangsung".'}
        </div>
      )}

      {/* Navigasi Tab: Profil Peserta + Metode Simulasi */}
      <div className="flex flex-col gap-5">
        <div className="overflow-x-auto pb-1 scrollbar-thin">
          <div className="inline-flex items-center gap-1.5 p-1.5 bg-muted/60 border border-border/70 rounded-xl">
            {/* Tab Profil Peserta */}
            <button
              type="button"
              onClick={() => setTabMetodeAktif("profil")}
              className={cn(
                "flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all whitespace-nowrap cursor-pointer",
                tabMetodeAktif === "profil"
                  ? "bg-primary text-primary-foreground shadow font-semibold"
                  : "text-muted-foreground hover:bg-muted/80 hover:text-foreground",
              )}
            >
              <User className="size-4 shrink-0" />
              <span>Profil Peserta</span>
            </button>

            {/* Tab Tiap Metode Simulasi */}
            {metodeList.map((m) => {
              const isAktif = tabMetodeAktif === m.metode.id.toString();

              return (
                <button
                  key={m.metode.id}
                  type="button"
                  onClick={() => setTabMetodeAktif(m.metode.id.toString())}
                  className={cn(
                    "flex items-center gap-2.5 px-4 py-2 text-sm font-medium rounded-lg transition-all whitespace-nowrap cursor-pointer",
                    isAktif
                      ? "bg-primary text-primary-foreground shadow font-semibold"
                      : "text-muted-foreground hover:bg-muted/80 hover:text-foreground",
                  )}
                >
                  <span>{m.metode.nama}</span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium transition-colors",
                      isAktif
                        ? "bg-white/20 text-white border-0"
                        : m.statusPengerjaan === "selesai"
                          ? "bg-primary text-primary-foreground font-semibold"
                          : m.statusPengerjaan === "draft"
                            ? "bg-secondary text-secondary-foreground"
                            : "border border-border/80 text-muted-foreground",
                    )}
                  >
                    {m.statusPengerjaan === "selesai" && <CheckCircle2 className="size-3" />}
                    {m.statusPengerjaan === "draft" && <FileEdit className="size-3" />}
                    {m.statusPengerjaan === "belum" && <Clock className="size-3" />}
                    {LABEL_STATUS[m.statusPengerjaan]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Konten Tab Profil Peserta */}
        {tabMetodeAktif === "profil" && (
          <PaneProfilPeserta
            kegiatanPeserta={kegiatanPeserta}
            metodeList={metodeList}
            bisaInput={bisaInput}
            onPilihMetode={(metodeId, modeRevisi) => {
              if (modeRevisi) {
                setRevisiMetodeIds((prev) => new Set(prev).add(metodeId));
              }
              setTabMetodeAktif(metodeId.toString());
            }}
          />
        )}

        {/* Konten Tiap Metode Simulasi */}
        {metodeList.map((m) => {
          if (tabMetodeAktif !== m.metode.id.toString()) return null;
          return (
            <PaneMetodeSimulasi
              key={m.metode.id}
              metodeItem={m}
              bisaInput={bisaInput}
              isRevisiMode={revisiMetodeIds.has(m.metode.id)}
              onToggleRevisi={(aktif) => {
                setRevisiMetodeIds((prev) => {
                  const next = new Set(prev);
                  if (aktif) next.add(m.metode.id);
                  else next.delete(m.metode.id);
                  return next;
                });
              }}
              onReload={() => router.refresh()}
            />
          );
        })}
      </div>
    </div>
  );
}

function PaneProfilPeserta({
  kegiatanPeserta,
  metodeList,
  bisaInput,
  onPilihMetode,
}: {
  kegiatanPeserta: Props["kegiatanPeserta"];
  metodeList: DetailMetodePenilaian[];
  bisaInput: boolean;
  onPilihMetode: (metodeId: number, modeRevisi?: boolean) => void;
}) {
  const p = kegiatanPeserta.peserta;
  const kj = kegiatanPeserta.kegiatanJabatan;

  const jenisKelaminLabel =
    p.jenisKelamin?.toLowerCase() === "l"
      ? "Laki-laki"
      : p.jenisKelamin?.toLowerCase() === "p"
        ? "Perempuan"
        : p.jenisKelamin ?? "-";

  return (
    <div className="flex flex-col gap-6">
      {/* Kartu Ringkasan Header Profil */}
      <Card>
        <CardContent className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-6">
          <div className="flex items-center gap-4">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary border border-primary/20">
              <User className="size-7" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight">{p.nama}</h2>
              <p className="font-mono text-sm text-muted-foreground">NIP: {p.nip}</p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Badge variant="outline" className="text-xs">
                  {p.jabatanSaatIni ?? "Pegawai"}
                </Badge>
                {p.pangkatGolongan && (
                  <Badge variant="secondary" className="text-xs">
                    {p.pangkatGolongan}
                  </Badge>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:items-end gap-1.5 text-xs text-muted-foreground border-t sm:border-t-0 pt-3 sm:pt-0">
            <span>Target Jabatan Asesmen:</span>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-foreground">{kj.namaJabatan}</span>
              <BadgeStatusKegiatan status={kj.status} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Grid Data Lengkap Profil Peserta */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Kolom 1: Data Identitas & Kepegawaian */}
        <Card>
          <CardHeader className="pb-3 border-b">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="size-4 text-primary" />
              <span>Data Identitas & Kepegawaian</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3.5 pt-4 text-sm">
            <div className="flex flex-col sm:flex-row sm:justify-between gap-1 pb-2 border-b">
              <span className="text-muted-foreground">Nama Lengkap</span>
              <span className="font-medium text-foreground">{p.nama}</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between gap-1 pb-2 border-b">
              <span className="text-muted-foreground">Nomor Induk Pegawai (NIP)</span>
              <span className="font-mono font-medium text-foreground">{p.nip}</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between gap-1 pb-2 border-b">
              <span className="text-muted-foreground">Jenis Kelamin</span>
              <span className="font-medium text-foreground">{jenisKelaminLabel}</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between gap-1 pb-2 border-b">
              <span className="text-muted-foreground">Pangkat / Golongan Ruang</span>
              <span className="font-medium text-foreground">{p.pangkatGolongan ?? "-"}</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
              <span className="text-muted-foreground flex items-center gap-1.5">
                <GraduationCap className="size-4" /> Pendidikan Terakhir
              </span>
              <span className="font-medium text-foreground">{p.pendidikanTerakhir ?? "-"}</span>
            </div>
          </CardContent>
        </Card>

        {/* Kolom 2: Jabatan & Unit Kerja */}
        <Card>
          <CardHeader className="pb-3 border-b">
            <CardTitle className="text-base flex items-center gap-2">
              <Briefcase className="size-4 text-primary" />
              <span>Jabatan & Instansi Saat Ini</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3.5 pt-4 text-sm">
            <div className="flex flex-col sm:flex-row sm:justify-between gap-1 pb-2 border-b">
              <span className="text-muted-foreground">Jabatan Saat Ini</span>
              <span className="font-medium text-foreground">{p.jabatanSaatIni ?? "-"}</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between gap-1 pb-2 border-b">
              <span className="text-muted-foreground">Jabatan Target</span>
              <span className="font-medium text-foreground">{p.jabatanTarget ?? kj.namaJabatan}</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between gap-1 pb-2 border-b">
              <span className="text-muted-foreground flex items-center gap-1.5">
                <Building className="size-4" /> Unit Kerja
              </span>
              <span className="font-medium text-foreground text-right">{p.unitKerja ?? "-"}</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between gap-1 pb-2 border-b">
              <span className="text-muted-foreground">Unit Organisasi Induk</span>
              <span className="font-medium text-foreground text-right">
                {p.unitOrganisasiInduk ?? p.instansi ?? "-"}
              </span>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
              <span className="text-muted-foreground">Kegiatan Asesmen</span>
              <span className="font-medium text-foreground text-right">{kj.kegiatan.judul}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Kartu Dokumen Peserta Asesmen (DRH & SACI) */}
      <Card>
        <CardHeader className="pb-3 border-b">
          <CardTitle className="text-base flex items-center gap-2">
            <FileText className="size-4 text-primary" />
            <span>Dokumen Peserta Asesmen (DRH &amp; SACI)</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 pt-4 sm:grid-cols-2">
          {/* Dokumen DRH */}
          <div className="flex items-center justify-between gap-3 rounded-lg border p-3.5">
            <div className="flex items-start gap-3 min-w-0">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                <FileText className="size-4" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold">Dokumen DRH</p>
                {p.drhObjectKey ? (
                  <p
                    className="font-mono text-xs text-muted-foreground truncate"
                    title={p.drhNamaFile ?? `DRH_${p.jabatanTarget ?? kj.namaJabatan}_${p.nama}.pdf`}
                  >
                    {p.drhNamaFile ?? `DRH_${p.jabatanTarget ?? kj.namaJabatan}_${p.nama}.pdf`}
                  </p>
                ) : (
                  <p className="text-xs italic text-muted-foreground">Belum ada dokumen DRH</p>
                )}
              </div>
            </div>
            {p.drhObjectKey ? (
              <Button variant="outline" size="sm" asChild className="h-8 text-xs shrink-0 gap-1.5">
                <a
                  href={`/api/peserta/${p.id}/dokumen/drh?kegiatanJabatanId=${kj.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>Lihat Dokumen</span>
                  <ExternalLink className="size-3.5" />
                </a>
              </Button>
            ) : (
              <Badge variant="outline" className="text-xs text-muted-foreground shrink-0">
                Belum Diunggah
              </Badge>
            )}
          </div>

          {/* Dokumen SACI */}
          <div className="flex items-center justify-between gap-3 rounded-lg border p-3.5">
            <div className="flex items-start gap-3 min-w-0">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                <FileText className="size-4" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold">Dokumen SACI</p>
                {p.saciObjectKey ? (
                  <p
                    className="font-mono text-xs text-muted-foreground truncate"
                    title={p.saciNamaFile ?? `SACI_${p.jabatanTarget ?? kj.namaJabatan}_${p.nama}.pdf`}
                  >
                    {p.saciNamaFile ?? `SACI_${p.jabatanTarget ?? kj.namaJabatan}_${p.nama}.pdf`}
                  </p>
                ) : (
                  <p className="text-xs italic text-muted-foreground">Belum ada dokumen SACI</p>
                )}
              </div>
            </div>
            {p.saciObjectKey ? (
              <Button variant="outline" size="sm" asChild className="h-8 text-xs shrink-0 gap-1.5">
                <a
                  href={`/api/peserta/${p.id}/dokumen/saci?kegiatanJabatanId=${kj.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>Lihat Dokumen</span>
                  <ExternalLink className="size-3.5" />
                </a>
              </Button>
            ) : (
              <Badge variant="outline" className="text-xs text-muted-foreground shrink-0">
                Belum Diunggah
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Kartu Daftar Metode Simulasi yang Diujikan */}
      <Card>
        <CardHeader className="pb-3 border-b">
          <CardTitle className="text-base flex items-center justify-between">
            <span>Metode Simulasi yang Ditugaskan Kepada Anda</span>
            <span className="text-xs font-normal text-muted-foreground">
              {metodeList.length} metode simulasi
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y">
            {metodeList.map((m, idx) => {
              return (
                <div
                  key={m.metode.id}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 hover:bg-muted/40 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-mono font-medium">
                      {idx + 1}
                    </span>
                    <div>
                      <h4 className="font-semibold text-sm">{m.metode.nama}</h4>
                      <p className="text-xs text-muted-foreground">
                        {m.kompetensiList.length} kompetensi diujikan ({m.progres} dinilai)
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 self-end sm:self-auto">
                    <Badge variant={VARIAN_STATUS[m.statusPengerjaan]} className="text-xs">
                      {m.statusPengerjaan === "selesai" && <CheckCircle2 className="size-3 mr-1" />}
                      {m.statusPengerjaan === "draft" && <FileEdit className="size-3 mr-1" />}
                      {m.statusPengerjaan === "belum" && <Clock className="size-3 mr-1" />}
                      {LABEL_STATUS[m.statusPengerjaan]}
                    </Badge>

                    {m.statusPengerjaan === "selesai" ? (
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => onPilihMetode(m.metode.id, false)}
                          className="gap-1.5 h-8 text-xs"
                        >
                          <span>Lihat Nilai</span>
                          <ArrowRight className="size-3.5" />
                        </Button>
                        {bisaInput && (
                          <Button
                            type="button"
                            size="sm"
                            variant="default"
                            onClick={() => onPilihMetode(m.metode.id, true)}
                            className="gap-1.5 h-8 text-xs"
                          >
                            <FileEdit className="size-3.5" />
                            <span>Revisi Nilai</span>
                          </Button>
                        )}
                      </div>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant={bisaInput ? "default" : "outline"}
                        onClick={() => onPilihMetode(m.metode.id, false)}
                        className="gap-1.5 h-8 text-xs"
                      >
                        <span>
                          {bisaInput
                            ? m.statusPengerjaan === "draft"
                              ? "Lanjutkan"
                              : "Buka Penilaian"
                            : "Lihat Nilai"}
                        </span>
                        <ArrowRight className="size-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function PaneMetodeSimulasi({
  metodeItem,
  bisaInput,
  isRevisiMode,
  onToggleRevisi,
  onReload,
}: {
  metodeItem: DetailMetodePenilaian;
  bisaInput: boolean;
  isRevisiMode: boolean;
  onToggleRevisi: (aktif: boolean) => void;
  onReload: () => void;
}) {
  const [penilaianMap, setPenilaianMap] = useState<Map<number, (typeof metodeItem.penilaianExisting)[0]>>(() => {
    return new Map(metodeItem.penilaianExisting.map((p) => [p.kompetensiId, p]));
  });

  const [pendingSubmit, startTransitionSubmit] = useTransition();

  const jumlahDinilai = useMemo(() => {
    return Array.from(penilaianMap.values()).filter((p) => p.skalaNilaiOpsiId).length;
  }, [penilaianMap]);

  const semuaKompetensiLengkap =
    metodeItem.kompetensiList.length > 0 && jumlahDinilai === metodeItem.kompetensiList.length;

  const terkunci = (!isRevisiMode && metodeItem.sudahSubmit) || !bisaInput;

  function handleSubmitMetode() {
    startTransitionSubmit(async () => {
      const hasil = await submitPenilaianAction(metodeItem.penugasanId);
      if (hasil.ok) {
        toast.success(
          isRevisiMode
            ? `Penilaian ${metodeItem.metode.nama} berhasil disubmit ulang!`
            : `Penilaian ${metodeItem.metode.nama} berhasil disubmit!`
        );
        onToggleRevisi(false);
        onReload();
      } else {
        toast.error(hasil.error);
      }
    });
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header Info Metode */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 bg-muted/40 rounded-lg border">
        <div>
          <h2 className="text-lg font-semibold">{metodeItem.metode.nama}</h2>
          <p className="text-xs text-muted-foreground">
            Menilai {metodeItem.kompetensiList.length} kompetensi yang diujikan pada simulasi ini.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {metodeItem.sudahSubmit && bisaInput && (
            <Button
              type="button"
              size="sm"
              variant={isRevisiMode ? "outline" : "secondary"}
              onClick={() => onToggleRevisi(!isRevisiMode)}
              className="gap-1.5 text-xs h-8"
            >
              <FileEdit className="size-3.5" />
              <span>{isRevisiMode ? "Kunci Tampilan" : "Revisi Penilaian"}</span>
            </Button>
          )}
          <Badge variant={VARIAN_STATUS[metodeItem.statusPengerjaan]} className="text-xs">
            {LABEL_STATUS[metodeItem.statusPengerjaan]}
          </Badge>
          <span className="font-mono text-xs text-muted-foreground">
            ({jumlahDinilai}/{metodeItem.kompetensiList.length} dinilai)
          </span>
        </div>
      </div>

      {/* Banner Notifikasi Status & Revisi */}
      {metodeItem.sudahSubmit && bisaInput && (
        isRevisiMode ? (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-amber-950 dark:text-amber-200">
            <div className="flex items-start gap-3">
              <FileEdit className="size-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
              <div className="text-sm">
                <span className="font-semibold">Mode Revisi Aktif:</span> Anda dapat mengubah evidence, indikator perilaku, dan skala nilai pada kompetensi di bawah ini. Pastikan klik <strong>Simpan Perubahan</strong> pada tiap kompetensi yang diubah, lalu tekan <strong>Submit Ulang Penilaian</strong> di bagian bawah.
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                onToggleRevisi(false);
                onReload();
              }}
              className="shrink-0 text-xs border-amber-500/40 hover:bg-amber-500/20"
            >
              Tutup Mode Revisi
            </Button>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-emerald-950 dark:text-emerald-200">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="size-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <div className="text-sm">
                <span className="font-semibold">Penilaian Selesai Disubmit:</span> Formulir saat ini dalam mode baca. Karena kegiatan belum difinalisasi oleh Admin, Anda masih dapat merevisi nilai jika diperlukan.
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              variant="default"
              onClick={() => onToggleRevisi(true)}
              className="gap-1.5 shrink-0 text-xs"
            >
              <FileEdit className="size-3.5" />
              <span>Revisi Penilaian</span>
            </Button>
          </div>
        )
      )}

      {!bisaInput && (
        <div className="flex items-center gap-3 rounded-xl border border-muted bg-muted/40 p-4 text-sm text-muted-foreground">
          <ShieldCheck className="size-5 shrink-0" />
          <span>
            {metodeItem.sudahSubmit
              ? "Penilaian simulasi ini telah selesai disubmit."
              : "Penilaian untuk metode simulasi ini belum disubmit."}{" "}
            Karena Target Jabatan tidak berstatus <strong>Berlangsung</strong>, penilaian tidak dapat diubah atau disubmit lagi.
          </span>
        </div>
      )}

      {metodeItem.kompetensiList.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <TableEmptyState icon={Clock}>
              Tidak ada kompetensi yang dikonfigurasi untuk simulasi ini pada Target Jabatan ini.
            </TableEmptyState>
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-4">
          {metodeItem.kompetensiList.map((k) => {
            const existing = penilaianMap.get(k.id);
            const opsiKompetensi = metodeItem.opsiNilaiSemua.filter((o) => o.kompetensiId === k.id);

            return (
              <KartuFormKompetensi
                key={k.id}
                penugasanId={metodeItem.penugasanId}
                kompetensiId={k.id}
                kodeKompetensi={k.kode}
                namaKompetensi={k.nama}
                opsiNilai={opsiKompetensi}
                evidenceAwal={existing?.evidence ?? ""}
                indikatorAwal={existing?.indikator ?? ""}
                nilaiTerpilihAwal={existing?.skalaNilaiOpsiId ?? null}
                statusAwal={existing?.status ?? "belum"}
                skorAwal={existing?.skor ?? null}
                terkunci={terkunci}
                isRevisi={isRevisiMode}
                onSaved={(updated) => {
                  setPenilaianMap((prev) => {
                    const next = new Map(prev);
                    next.set(k.id, updated);
                    return next;
                  });
                }}
              />
            );
          })}
        </div>
      )}

      {/* Selesaikan Penilaian Card untuk Metode ini */}
      <Card className="border-t-2 border-t-primary/20">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center justify-between">
            <span>Selesaikan {metodeItem.metode.nama}</span>
            <span className="text-sm font-normal text-muted-foreground">
              {jumlahDinilai} dari {metodeItem.kompetensiList.length} kompetensi dinilai
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {/* Progress Bar */}
          <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
            <div
              className={cn(
                "h-full transition-all duration-300",
                semuaKompetensiLengkap ? "bg-emerald-600" : "bg-primary",
              )}
              style={{
                width: `${
                  metodeItem.kompetensiList.length > 0
                    ? (jumlahDinilai / metodeItem.kompetensiList.length) * 100
                    : 0
                }%`,
              }}
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
            <div>
              {metodeItem.sudahSubmit ? (
                isRevisiMode ? (
                  <p className="text-sm font-medium text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                    <FileEdit className="size-4" /> Mode revisi aktif. Klik submit ulang setelah semua perubahan selesai disimpan.
                  </p>
                ) : (
                  <p className="text-sm font-medium text-emerald-600 flex items-center gap-1.5">
                    <ShieldCheck className="size-4" /> Penilaian untuk metode simulasi ini telah disubmit.
                  </p>
                )
              ) : !bisaInput ? (
                <p className="text-sm text-amber-600">
                  Target Jabatan tidak berstatus Berlangsung — penilaian tidak dapat diubah atau disubmit.
                </p>
              ) : semuaKompetensiLengkap ? (
                <p className="text-sm text-emerald-600 font-medium">
                  Seluruh kompetensi pada metode ini telah dinilai. Anda dapat men-submit penilaian sekarang.
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Lengkapi seluruh {metodeItem.kompetensiList.length} kompetensi untuk mengaktifkan tombol submit metode ini.
                </p>
              )}
            </div>

            {(!metodeItem.sudahSubmit || isRevisiMode) && bisaInput && (
              <Button
                onClick={handleSubmitMetode}
                disabled={pendingSubmit || !semuaKompetensiLengkap || !bisaInput}
                size="lg"
                className="gap-2 shrink-0"
              >
                {pendingSubmit
                  ? "Menyimpan & Mengirim..."
                  : isRevisiMode
                    ? `Submit Ulang ${metodeItem.metode.nama}`
                    : `Submit ${metodeItem.metode.nama}`}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function KartuFormKompetensi({
  penugasanId,
  kompetensiId,
  kodeKompetensi,
  namaKompetensi,
  opsiNilai,
  evidenceAwal,
  indikatorAwal,
  nilaiTerpilihAwal,
  statusAwal,
  skorAwal,
  terkunci,
  isRevisi,
  onSaved,
}: {
  penugasanId: string;
  kompetensiId: number;
  kodeKompetensi: string;
  namaKompetensi: string;
  opsiNilai: { id: string; label: string; skor: number }[];
  evidenceAwal: string;
  indikatorAwal: string;
  nilaiTerpilihAwal: string | null;
  statusAwal: "belum" | "draft" | "submitted";
  skorAwal: string | null;
  terkunci: boolean;
  isRevisi?: boolean;
  onSaved: (item: {
    kompetensiId: number;
    evidence: string;
    indikator: string;
    skalaNilaiOpsiId: string;
    skor: string;
    status: "draft" | "submitted";
  }) => void;
}) {
  const [evidence, setEvidence] = useState(evidenceAwal);
  const [indikator, setIndikator] = useState(indikatorAwal);
  const [nilaiId, setNilaiId] = useState(nilaiTerpilihAwal ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function simpan() {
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
        kompetensiId,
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
        kompetensiId,
        evidence,
        indikator,
        skalaNilaiOpsiId: nilaiId,
        skor: skorBaru,
        status: "draft",
      });

      toast.success(
        isRevisi
          ? `Perubahan penilaian ${namaKompetensi} berhasil disimpan`
          : `Penilaian ${namaKompetensi} tersimpan`
      );
      router.refresh();
    });
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <div>
          <CardTitle className="text-base">{namaKompetensi}</CardTitle>
          <span className="font-mono text-xs text-muted-foreground">{kodeKompetensi}</span>
        </div>
        <div className="flex items-center gap-2">
          {skorAwal && (
            <span className="font-mono text-xs font-medium px-2 py-1 bg-muted rounded border">
              Skor: {skorAwal}
            </span>
          )}
          <Badge
            variant={
              statusAwal === "submitted" ? "default" : statusAwal === "draft" ? "secondary" : "outline"
            }
            className="text-xs"
          >
            {statusAwal === "submitted" ? "Tersubmit" : statusAwal === "draft" ? "Draf" : "Belum dinilai"}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        {/* Evidence Wysiwyg */}
        <div className="flex flex-col gap-2">
          <Label className="font-medium text-xs">Evidence yang Diamati</Label>
          <EditorWysiwyg
            value={evidence}
            onChange={setEvidence}
            disabled={terkunci}
            placeholder="Tulis narasi bebas mengenai perilaku atau bukti yang diamati pada simulasi ini..."
          />
        </div>

        {/* Indikator Input */}
        <div className="flex flex-col gap-2">
          <Label className="font-medium text-xs">Indikator Perilaku</Label>
          <Input
            value={indikator}
            onChange={(e) => setIndikator(e.target.value)}
            disabled={terkunci}
            placeholder="Indikator perilaku spesifik yang menjadi dasar penilaian..."
            className="w-full"
          />
        </div>

        {/* Pilihan Nilai */}
        <div className="flex flex-col gap-2">
          <Label className="font-medium text-xs">Skor Kompetensi</Label>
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

        {!terkunci && (
          <div className="pt-2">
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={simpan}
              disabled={pending}
              className="gap-1.5"
            >
              <Save className="size-4" />
              <span>
                {pending
                  ? "Menyimpan..."
                  : isRevisi
                    ? "Simpan Perubahan"
                    : "Simpan Penilaian"}
              </span>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
