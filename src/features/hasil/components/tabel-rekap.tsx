"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BadgeRekomendasi } from "@/features/hasil/components/badge-rekomendasi";
import { ubahQuery } from "@/lib/query-string";
import { cn } from "@/lib/utils";
import type { BarisRekap, UrutkanRekap } from "@/features/hasil/queries";
import type { Rekomendasi } from "@/features/skoring/hitung";

interface Props {
  rekap: BarisRekap[];
  /** Nomor awal baris pertama (default 1, atau mengikuti halaman pada paginasi). */
  mulaiNomor?: number;
  /**
   * Kalau diisi, sorting dikendalikan lewat URL searchParams (dipakai Rekap Hasil Admin yang berpaginasi).
   * Kalau dikosongkan, TabelRekap otomatis menyediakan sorting interaktif di sisi client (dipakai Rekap Live Score),
   * dengan urutan default: skor JPM tertinggi terlebih dahulu (descending).
   */
  sort?: {
    urutkanAktif?: UrutkanRekap;
    arahAktif?: "asc" | "desc";
    searchParams?: Record<string, string | undefined>;
  };
}

const RANK_REKOMENDASI: Record<Rekomendasi, number> = {
  KURANG_MEMENUHI_SYARAT: 0,
  MASIH_MEMENUHI_SYARAT: 1,
  MEMENUHI_SYARAT: 2,
};

function urutkanRekapClient(
  rekap: BarisRekap[],
  urutkan: UrutkanRekap,
  arah: "asc" | "desc",
): BarisRekap[] {
  const dir = arah === "desc" ? -1 : 1;
  return [...rekap].sort((a, b) => {
    if (urutkan === "nama") {
      return a.nama.localeCompare(b.nama, "id") * dir;
    }
    if (urutkan === "rekomendasi") {
      const ra = a.lengkap && a.rekomendasi ? RANK_REKOMENDASI[a.rekomendasi] : -1;
      const rb = b.lengkap && b.rekomendasi ? RANK_REKOMENDASI[b.rekomendasi] : -1;
      if (ra !== rb) return (ra - rb) * dir;
      return a.nama.localeCompare(b.nama, "id");
    }
    if (urutkan === "kelengkapan") {
      const ka = a.lengkap ? 2 : a.perKompetensi.some((k) => k.capaian > 0) ? 1 : 0;
      const kb = b.lengkap ? 2 : b.perKompetensi.some((k) => k.capaian > 0) ? 1 : 0;
      if (ka !== kb) return (ka - kb) * dir;
      return a.nama.localeCompare(b.nama, "id");
    }
    if (urutkan.startsWith("komp:")) {
      const kode = urutkan.slice(5);
      const va = a.perKompetensi.find((k) => k.kode === kode)?.capaian ?? 0;
      const vb = b.perKompetensi.find((k) => k.kode === kode)?.capaian ?? 0;
      if (va !== vb) return (va - vb) * dir;
      return a.nama.localeCompare(b.nama, "id");
    }

    const va = urutkan === "totalSkor" ? a.totalSkor : a.jpm;
    const vb = urutkan === "totalSkor" ? b.totalSkor : b.jpm;
    if (va === null && vb === null) return a.nama.localeCompare(b.nama, "id");
    if (va === null) return 1;
    if (vb === null) return -1;
    if (va !== vb) return (va - vb) * dir;

    const sa = a.totalSkor ?? 0;
    const sb = b.totalSkor ?? 0;
    if (sa !== sb) return (sa - sb) * dir;
    return a.nama.localeCompare(b.nama, "id");
  });
}

/** Tabel Peserta/Capaian per Kompetensi/Total Skor/JPM/Rekomendasi/Kelengkapan — dipakai Rekap admin & Rekap Live Score asesor. */
export function TabelRekap({ rekap, mulaiNomor = 1, sort }: Props) {
  // Default sorting: skor JPM tertinggi terlebih dahulu ("jpm", "desc")
  const [urutkanLokal, setUrutkanLokal] = useState<UrutkanRekap>("jpm");
  const [arahLokal, setArahLokal] = useState<"asc" | "desc">("desc");

  const urutkanAktif = sort ? (sort.urutkanAktif ?? "jpm") : urutkanLokal;
  const arahAktif = sort ? (sort.arahAktif ?? "desc") : arahLokal;

  const dataTampil = useMemo(() => {
    // Jika dikendalikan oleh prop `sort` (server-side di RekapPage), urutan baris sudah di-sort oleh server
    if (sort) return rekap;
    return urutkanRekapClient(rekap, urutkanLokal, arahLokal);
  }, [rekap, sort, urutkanLokal, arahLokal]);

  // Daftar kolom kompetensi diambil dari baris pertama yang memiliki daftar kompetensi
  const daftarKompetensi =
    rekap.find((r) => r.perKompetensi.length > 0)?.perKompetensi.map((k) => ({
      kode: k.kode,
      nama: k.nama,
    })) ?? [];

  function arahBerikutnyaUntuk(field: UrutkanRekap): "asc" | "desc" {
    if (urutkanAktif === field) {
      return arahAktif === "desc" ? "asc" : "desc";
    }
    // Kolom teks (nama) default asc (A-Z), sedangkan kolom skor/angka default desc (tertinggi dulu)
    return field === "nama" ? "asc" : "desc";
  }

  function handleSortLokal(field: UrutkanRekap) {
    const nextArah = arahBerikutnyaUntuk(field);
    setUrutkanLokal(field);
    setArahLokal(nextArah);
  }

  function renderHeaderSortable(
    field: UrutkanRekap,
    label: string,
    opsi?: { className?: string; title?: string; center?: boolean },
  ) {
    const aktif = urutkanAktif === field;
    const nextArah = arahBerikutnyaUntuk(field);
    const Ikon = aktif ? (arahAktif === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;

    const isi = (
      <>
        <span>{label}</span>
        <Ikon className={cn("size-3 shrink-0", aktif ? "text-primary" : "opacity-50")} />
      </>
    );

    const kelasLinkAtauBtn = cn(
      "inline-flex items-center gap-1 transition-colors hover:text-foreground cursor-pointer select-none",
      aktif ? "text-foreground font-semibold" : "text-muted-foreground",
      opsi?.center && "justify-center w-full",
    );

    return (
      <TableHead key={field} className={opsi?.className} title={opsi?.title}>
        {sort ? (
          <Link
            href={ubahQuery(sort.searchParams ?? {}, { urutkan: field, arah: nextArah, halaman: undefined })}
            className={kelasLinkAtauBtn}
          >
            {isi}
          </Link>
        ) : (
          <button type="button" onClick={() => handleSortLokal(field)} className={kelasLinkAtauBtn}>
            {isi}
          </button>
        )}
      </TableHead>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-12 text-center pl-6">No.</TableHead>

          {renderHeaderSortable("nama", "Peserta", { className: "w-[220px] min-w-44" })}

          {daftarKompetensi.map((k) =>
            renderHeaderSortable(`komp:${k.kode}`, k.kode, {
              className: "text-center font-mono text-xs",
              title: `Urutkan berdasarkan ${k.nama}`,
              center: true,
            }),
          )}

          {renderHeaderSortable("totalSkor", "Total Skor", { className: "whitespace-nowrap" })}
          {renderHeaderSortable("jpm", "JPM", { className: "whitespace-nowrap" })}
          {renderHeaderSortable("rekomendasi", "Rekomendasi", { className: "whitespace-nowrap" })}
          {renderHeaderSortable("kelengkapan", "Kelengkapan", { className: "pr-6 whitespace-nowrap" })}
        </TableRow>
      </TableHeader>
      <TableBody>
        {dataTampil.map((r, idx) => {
          const mapCapaian = new Map(r.perKompetensi.map((k) => [k.kode, k.capaian]));
          return (
            <TableRow key={r.kegiatanPesertaId}>
              <TableCell className="pl-6 text-center font-mono text-xs text-muted-foreground whitespace-nowrap">
                {mulaiNomor + idx}
              </TableCell>
              <TableCell className="font-medium whitespace-nowrap max-w-[220px] truncate" title={r.nama}>
                {r.nama}
              </TableCell>
              {daftarKompetensi.map((k) => {
                const nilai = mapCapaian.get(k.kode);
                return (
                  <TableCell
                    key={k.kode}
                    className="text-center font-mono text-xs text-muted-foreground whitespace-nowrap"
                    title={`${k.nama}: ${nilai !== undefined ? nilai.toFixed(2) : "-"}`}
                  >
                    {nilai !== undefined && nilai > 0 ? nilai.toFixed(2) : "0.00"}
                  </TableCell>
                );
              })}
              <TableCell className="font-mono font-medium text-foreground whitespace-nowrap">
                {r.totalSkor !== null ? `${r.totalSkor.toFixed(2)} / ${r.totalStandar}` : "-"}
              </TableCell>
              <TableCell className="font-mono font-semibold whitespace-nowrap">
                {r.jpm !== null ? `${(r.jpm * 100).toFixed(2)}%` : "-"}
              </TableCell>
              <TableCell className="whitespace-nowrap">
                <BadgeRekomendasi rekomendasi={r.lengkap ? r.rekomendasi : null} />
              </TableCell>
              <TableCell className="pr-6 whitespace-nowrap">
                {r.lengkap ? (
                  <Badge variant="secondary">Lengkap</Badge>
                ) : (
                  <Badge variant="outline">
                    {r.perKompetensi.some((k) => k.capaian > 0) ? "Sebagian" : "Belum dinilai"}
                  </Badge>
                )}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
