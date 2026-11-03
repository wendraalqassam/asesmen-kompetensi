import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ThUrut } from "@/components/shared/th-urut";
import { BadgeRekomendasi } from "@/features/hasil/components/badge-rekomendasi";
import type { BarisRekap, UrutkanRekap } from "@/features/hasil/queries";

interface Props {
  rekap: BarisRekap[];
  /** Kalau diisi, header kolom yang sortable jadi bisa diklik (dipakai Rekap admin). Kosong = header statis (Rekap Live Score asesor). */
  sort?: {
    urutkanAktif?: UrutkanRekap;
    arahAktif?: "asc" | "desc";
    buatHref: (field: UrutkanRekap, arah: "asc" | "desc") => string;
  };
}

/** Tabel Peserta/Capaian per Kompetensi/Total Skor/JPM/Rekomendasi/Kelengkapan — dipakai Rekap admin & Rekap Live Score asesor. */
export function TabelRekap({ rekap, sort }: Props) {
  // Daftar kolom kompetensi diambil dari baris pertama yang memiliki daftar kompetensi
  const daftarKompetensi =
    rekap.find((r) => r.perKompetensi.length > 0)?.perKompetensi.map((k) => ({
      kode: k.kode,
      nama: k.nama,
    })) ?? [];

  return (
    <Table>
      <TableHeader>
        <TableRow>
          {sort ? (
            <ThUrut
              field="nama"
              label="Peserta"
              urutkanAktif={sort.urutkanAktif}
              arahAktif={sort.arahAktif}
              buatHref={(f, a) => sort.buatHref(f as UrutkanRekap, a)}
              className="min-w-40 pl-6"
            />
          ) : (
            <TableHead className="min-w-40 pl-6">Peserta</TableHead>
          )}

          {daftarKompetensi.map((k) => (
            <TableHead key={k.kode} className="text-center font-mono text-xs" title={k.nama}>
              {k.kode}
            </TableHead>
          ))}

          {sort ? (
            <>
              <ThUrut
                field="totalSkor"
                label="Total Skor"
                urutkanAktif={sort.urutkanAktif}
                arahAktif={sort.arahAktif}
                buatHref={(f, a) => sort.buatHref(f as UrutkanRekap, a)}
              />
              <ThUrut
                field="jpm"
                label="JPM"
                urutkanAktif={sort.urutkanAktif}
                arahAktif={sort.arahAktif}
                buatHref={(f, a) => sort.buatHref(f as UrutkanRekap, a)}
              />
              <ThUrut
                field="rekomendasi"
                label="Rekomendasi"
                urutkanAktif={sort.urutkanAktif}
                arahAktif={sort.arahAktif}
                buatHref={(f, a) => sort.buatHref(f as UrutkanRekap, a)}
              />
            </>
          ) : (
            <>
              <TableHead>Total Skor</TableHead>
              <TableHead>JPM</TableHead>
              <TableHead>Rekomendasi</TableHead>
            </>
          )}
          <TableHead className="pr-6">Kelengkapan</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rekap.map((r) => {
          const mapCapaian = new Map(r.perKompetensi.map((k) => [k.kode, k.capaian]));
          return (
            <TableRow key={r.kegiatanPesertaId}>
              <TableCell className="pl-6 font-medium">{r.nama}</TableCell>
              {daftarKompetensi.map((k) => {
                const nilai = mapCapaian.get(k.kode);
                return (
                  <TableCell key={k.kode} className="text-center font-mono text-xs text-muted-foreground" title={`${k.nama}: ${nilai !== undefined ? nilai.toFixed(2) : "-"}`}>
                    {nilai !== undefined && nilai > 0 ? nilai.toFixed(2) : "0.00"}
                  </TableCell>
                );
              })}
              <TableCell className="font-mono font-medium text-foreground">
                {r.totalSkor !== null ? `${r.totalSkor.toFixed(2)} / ${r.totalStandar}` : "-"}
              </TableCell>
              <TableCell className="font-mono font-semibold">{r.jpm !== null ? `${(r.jpm * 100).toFixed(2)}%` : "-"}</TableCell>
              <TableCell>
                <BadgeRekomendasi rekomendasi={r.lengkap ? r.rekomendasi : null} />
              </TableCell>
              <TableCell className="pr-6">
                {r.lengkap ? (
                  <Badge variant="secondary">Lengkap</Badge>
                ) : (
                  <Badge variant="outline">{r.perKompetensi.some((k) => k.capaian > 0) ? "Sebagian" : "Belum dinilai"}</Badge>
                )}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
