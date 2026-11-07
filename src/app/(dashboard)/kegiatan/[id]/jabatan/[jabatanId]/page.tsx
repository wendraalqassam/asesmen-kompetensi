import { notFound } from "next/navigation";
import { ExternalLink, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TableEmptyState } from "@/components/shared/table-empty-state";
import { InputCari } from "@/components/shared/input-cari";
import { ThUrut } from "@/components/shared/th-urut";
import { PaginationNav } from "@/components/shared/pagination-nav";
import { ubahQuery } from "@/lib/query-string";
import { kegiatanJabatanById, metodeKompetensiJabatan } from "@/features/kegiatan-jabatan/queries";
import { FormPengaturanJabatan } from "@/features/kegiatan-jabatan/components/form-pengaturan-jabatan";
import { FormMetode } from "@/features/kegiatan-jabatan/components/form-metode";
import { FormKompetensiSimulasi } from "@/features/kegiatan-jabatan/components/form-kompetensi-simulasi";
import { KartuBobotPenilaian } from "@/features/kegiatan-jabatan/components/kartu-bobot-penilaian";
import { daftarPesertaKegiatanPaged, daftarPesertaRingkasJabatan, type UrutkanPeserta } from "@/features/peserta/queries";
import { DialogTambahPeserta } from "@/features/peserta/components/dialog-tambah-peserta";
import { DialogImportPeserta } from "@/features/peserta/components/dialog-import-peserta";
import { DialogDetailPeserta } from "@/features/peserta/components/dialog-detail-peserta";
import { DialogEditPeserta } from "@/features/peserta/components/dialog-edit-peserta";
import { DialogHapusPeserta } from "@/features/peserta/components/dialog-hapus-peserta";
import { DialogUploadDokumenPeserta } from "@/features/peserta/components/dialog-upload-dokumen-peserta";
import { DialogUploadDokumenMassal } from "@/features/peserta/components/dialog-upload-dokumen-massal";
import { daftarKompetensiAktif, daftarMetode } from "@/features/master/queries";
import { pengaturanTerkunci } from "@/features/kegiatan/service";
import { sesiAktifView } from "@/features/auth/peran-aktif";
import { adalahAdmin } from "@/lib/types";

export default async function RingkasanJabatanPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; jabatanId: string }>;
  searchParams: Promise<{ cari?: string; urutkan?: string; arah?: string; halaman?: string }>;
}) {
  const { id, jabatanId } = await params;
  const sp = await searchParams;
  const jabatan = await kegiatanJabatanById(jabatanId); // di-cache — sudah diambil layout
  if (!jabatan) notFound();

  const urutkan = (sp.urutkan as UrutkanPeserta | undefined) ?? "noUrut";
  const arah = sp.arah === "desc" ? "desc" : "asc";
  const halaman = Math.max(1, Number(sp.halaman) || 1);

  const [pesertaPaged, semuaPeserta, metodeSemua, kompetensiAktif, metodeKompetensiAwal, sesi] = await Promise.all([
    daftarPesertaKegiatanPaged(jabatan.id, { cari: sp.cari, urutkan, arah, halaman }),
    daftarPesertaRingkasJabatan(jabatan.id),
    daftarMetode(),
    daftarKompetensiAktif(),
    metodeKompetensiJabatan(jabatan.id),
    sesiAktifView(),
  ]);
  const { data: peserta, totalHalaman } = pesertaPaged;
  const buatHrefPeserta = (override: Record<string, string | number | undefined>) => ubahQuery(sp, override);

  const metodeTerpilihAwal = jabatan.metode.map((m) => m.metodeId);
  const kompetensiTerpilihAwal = jabatan.kompetensi.map((k) => k.kompetensiId);
  const metodeTerpilih = jabatan.metode.map((m) => ({ id: m.metodeId, nama: m.metode.nama, kode: m.metode.kode }));
  const kompetensiTerpilih = jabatan.kompetensi.map((k) => ({
    id: k.kompetensiId,
    nama: k.kompetensi.nama,
    kode: k.kompetensi.kode,
    kategori: k.kompetensi.kategori,
    levelStandar: k.levelStandar,
  }));
  const cakupanAwal = Object.fromEntries(metodeKompetensiAwal);
  // Pilihan yang ditawarkan = kompetensi aktif ∪ yang sudah dipilih Target
  // Jabatan ini (walau nonaktif) — supaya kompetensi yang dinonaktifkan
  // belakangan tidak diam-diam hilang dari daftar kalau Target Jabatan ini
  // sudah kadung memakainya (admin masih bisa lihat & lepas centangnya).
  const kompetensiPilihan = [
    ...kompetensiAktif.map((k) => ({ id: k.id, nama: k.nama, kode: k.kode, nonaktif: false })),
    ...kompetensiTerpilih
      .filter((k) => !kompetensiAktif.some((a) => a.id === k.id))
      .map((k) => ({ ...k, nonaktif: true })),
  ];
  const terkunci = pengaturanTerkunci(jabatan.status);
  const statusReviewAtauFinal = jabatan.status === "review" || jabatan.status === "final";
  const pesertaTerkunci = !adalahAdmin(sesi.role) || statusReviewAtauFinal;

  return (
    <div className="flex flex-col gap-6">
      {statusReviewAtauFinal && (
        <div className="rounded-md border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200">
          Target Jabatan ini sudah mencapai tahap <strong>{jabatan.status}</strong>. Seluruh formulir pengaturan dan data peserta telah dikunci dan tidak dapat diubah lagi.
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Pengaturan</CardTitle>
          </CardHeader>
          <CardContent>
            <FormPengaturanJabatan
              kegiatanId={id}
              kegiatanJabatanId={jabatan.id}
              namaJabatanAwal={jabatan.namaJabatan}
              levelStandarAwal={jabatan.levelStandar}
              levelStandarTerkunci={terkunci}
              terkunci={statusReviewAtauFinal}
            />
          </CardContent>
        </Card>

        <Card id="metode">
          <CardHeader>
            <CardTitle>Metode</CardTitle>
          </CardHeader>
          <CardContent>
            <FormMetode
              kegiatanId={id}
              kegiatanJabatanId={jabatan.id}
              metodeSemua={metodeSemua.map((m) => ({ id: m.id, nama: m.nama }))}
              terpilihAwal={metodeTerpilihAwal}
              terkunci={terkunci}
            />
          </CardContent>
        </Card>

        <Card id="kompetensi-simulasi">
          <CardHeader>
            <CardTitle>Kompetensi Simulasi</CardTitle>
          </CardHeader>
          <CardContent>
            <FormKompetensiSimulasi
              kegiatanId={id}
              kegiatanJabatanId={jabatan.id}
              kompetensiSemua={kompetensiPilihan}
              terpilihAwal={kompetensiTerpilihAwal}
              terkunci={terkunci}
            />
          </CardContent>
        </Card>
      </div>

      <Card id="bobot-penilaian">
        <CardHeader>
          <CardTitle>Bobot Penilaian</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <KartuBobotPenilaian
            kegiatanId={id}
            kegiatanJabatanId={jabatan.id}
            metodeSemua={metodeTerpilih}
            kompetensiSemua={kompetensiTerpilih}
            awal={cakupanAwal}
            terkunci={terkunci}
          />
        </CardContent>
      </Card>

      <Card id="peserta">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle>Peserta</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <DialogUploadDokumenMassal
              kegiatanId={id}
              kegiatanJabatanId={jabatan.id}
              namaJabatanDefault={jabatan.namaJabatan}
              pesertaList={semuaPeserta.map((kp) => ({
                id: kp.peserta.id,
                nip: kp.peserta.nip,
                nama: kp.peserta.nama,
                jabatanTarget: kp.peserta.jabatanTarget,
                drhObjectKey: kp.peserta.drhObjectKey,
                saciObjectKey: kp.peserta.saciObjectKey,
              }))}
              disabled={pesertaTerkunci || semuaPeserta.length === 0}
            />
            <DialogImportPeserta kegiatanId={id} kegiatanJabatanId={jabatan.id} disabled={pesertaTerkunci} />
            <DialogTambahPeserta kegiatanId={id} kegiatanJabatanId={jabatan.id} disabled={pesertaTerkunci} />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="px-6 pb-3">
            <InputCari placeholder="Cari nama atau NIP..." />
          </div>
          {peserta.length === 0 ? (
            <TableEmptyState icon={Users}>
              {sp.cari ? "Tidak ada peserta yang cocok dengan pencarian." : "Belum ada peserta terdaftar pada Target Jabatan ini."}
            </TableEmptyState>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <ThUrut
                      field="noUrut"
                      label="No."
                      urutkanAktif={urutkan}
                      arahAktif={arah}
                      buatHref={(f, a) => buatHrefPeserta({ urutkan: f, arah: a, halaman: undefined })}
                      className="w-12 pl-6"
                    />
                    <ThUrut
                      field="nama"
                      label="Nama"
                      urutkanAktif={urutkan}
                      arahAktif={arah}
                      buatHref={(f, a) => buatHrefPeserta({ urutkan: f, arah: a, halaman: undefined })}
                    />
                    <ThUrut
                      field="nip"
                      label="NIP"
                      urutkanAktif={urutkan}
                      arahAktif={arah}
                      buatHref={(f, a) => buatHrefPeserta({ urutkan: f, arah: a, halaman: undefined })}
                    />
                    <ThUrut
                      field="jabatanSaatIni"
                      label="Jabatan Saat Ini"
                      urutkanAktif={urutkan}
                      arahAktif={arah}
                      buatHref={(f, a) => buatHrefPeserta({ urutkan: f, arah: a, halaman: undefined })}
                    />
                    <TableHead>Dokumen</TableHead>
                    <TableHead className="pr-6" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {peserta.map((kp) => (
                    <TableRow key={kp.id}>
                      <TableCell className="pl-6 text-muted-foreground">{kp.noUrut}</TableCell>
                      <TableCell className="font-medium">{kp.peserta.nama}</TableCell>
                      <TableCell className="font-mono text-muted-foreground">{kp.peserta.nip}</TableCell>
                      <TableCell className="text-muted-foreground">{kp.peserta.jabatanSaatIni ?? "-"}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          {kp.peserta.drhObjectKey ? (
                            <Badge variant="secondary" asChild className="text-[11px] hover:bg-primary hover:text-primary-foreground transition-colors">
                              <a
                                href={`/api/peserta/${kp.peserta.id}/dokumen/drh?kegiatanJabatanId=${jabatan.id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={kp.peserta.drhNamaFile ?? "Lihat Dokumen DRH"}
                              >
                                DRH <ExternalLink className="size-2.5 ml-0.5" />
                              </a>
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-[11px] text-muted-foreground opacity-60">
                              DRH -
                            </Badge>
                          )}
                          {kp.peserta.saciObjectKey ? (
                            <Badge variant="secondary" asChild className="text-[11px] hover:bg-primary hover:text-primary-foreground transition-colors">
                              <a
                                href={`/api/peserta/${kp.peserta.id}/dokumen/saci?kegiatanJabatanId=${jabatan.id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={kp.peserta.saciNamaFile ?? "Lihat Dokumen SACI"}
                              >
                                SACI <ExternalLink className="size-2.5 ml-0.5" />
                              </a>
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-[11px] text-muted-foreground opacity-60">
                              SACI -
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="pr-6 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <DialogDetailPeserta peserta={kp.peserta} kegiatanJabatanId={jabatan.id} />
                          <DialogUploadDokumenPeserta
                            kegiatanId={id}
                            kegiatanJabatanId={jabatan.id}
                            namaJabatanDefault={jabatan.namaJabatan}
                            peserta={kp.peserta}
                            terkunci={pesertaTerkunci}
                          />
                          <DialogEditPeserta
                            kegiatanId={id}
                            kegiatanJabatanId={jabatan.id}
                            peserta={kp.peserta}
                            terkunci={pesertaTerkunci}
                          />
                          <DialogHapusPeserta
                            kegiatanId={id}
                            kegiatanJabatanId={jabatan.id}
                            kegiatanPesertaId={kp.id}
                            namaPeserta={kp.peserta.nama}
                            terkunci={pesertaTerkunci}
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <PaginationNav halaman={halaman} totalHalaman={totalHalaman} buatHref={(h) => buatHrefPeserta({ halaman: h })} />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
