"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { ArrowRight, Briefcase, CalendarDays, ChevronDown, ChevronRight, ClipboardList } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BadgeStatusKegiatan } from "@/features/kegiatan/components/badge-status-kegiatan";
import type { StatusKegiatan } from "@/generated/prisma/client";

export interface MetodeNode {
  id: number;
  nama: string;
  selesai: number;
  total: number;
}
export interface JabatanNode {
  id: string;
  nama: string;
  status: StatusKegiatan;
  metode: MetodeNode[];
}
export interface KegiatanNode {
  id: string;
  judul: string;
  jabatan: JabatanNode[];
}

function jumlahkan(list: { selesai: number; total: number }[]) {
  return list.reduce((acc, m) => ({ selesai: acc.selesai + m.selesai, total: acc.total + m.total }), {
    selesai: 0,
    total: 0,
  });
}

/** Badge ringkasan "X/Y selesai" — hijau kalau semua selesai, netral kalau belum. */
function BadgeRingkas({ selesai, total }: { selesai: number; total: number }) {
  return (
    <Badge variant={selesai === total && total > 0 ? "default" : "outline"} className="font-mono font-normal">
      {selesai}/{total} selesai
    </Badge>
  );
}

/**
 * Treeview Kegiatan → Target Jabatan (expand inline, jumlahnya biasanya
 * sedikit per asesor) → Simulasi (metode). Baris Simulasi BUKAN toggle
 * expand lagi — langsung LINK ke halaman tersendiri berisi daftar peserta
 * (dengan pencarian & paginasi), supaya Target Jabatan dengan peserta
 * banyak tidak membuat satu halaman ini meledak panjang (dulu peserta
 * nge-expand inline sebagai level ke-4 di tree yang sama — lihat riwayat
 * git untuk versi lamanya).
 */
export function TreeviewPenilaian({ data }: { data: KegiatanNode[] }) {
  const [terbuka, setTerbuka] = useState<Set<string>>(new Set());

  function toggle(kunci: string) {
    setTerbuka((prev) => {
      const next = new Set(prev);
      if (next.has(kunci)) next.delete(kunci);
      else next.add(kunci);
      return next;
    });
  }

  return (
    <Table>
      <TableHeader className="sr-only">
        <TableRow>
          <TableHead>Kegiatan / Target Jabatan / Simulasi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.map((kegiatan) => {
          const kunciKegiatan = `k:${kegiatan.id}`;
          const bukaKegiatan = terbuka.has(kunciKegiatan);
          const ringkasKegiatan = jumlahkan(kegiatan.jabatan.flatMap((j) => j.metode));
          return (
            <Fragment key={kunciKegiatan}>
              <TableRow className="cursor-pointer bg-muted/40 hover:bg-muted/60" onClick={() => toggle(kunciKegiatan)}>
                <TableCell colSpan={4} className="py-3 pl-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 font-semibold">
                      {bukaKegiatan ? (
                        <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
                      ) : (
                        <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                      )}
                      <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
                      {kegiatan.judul}
                    </div>
                    <BadgeRingkas {...ringkasKegiatan} />
                  </div>
                </TableCell>
              </TableRow>

              {bukaKegiatan &&
                kegiatan.jabatan.map((jabatan) => {
                  const kunciJabatan = `j:${jabatan.id}`;
                  const bukaJabatan = terbuka.has(kunciJabatan);
                  const ringkasJabatan = jumlahkan(jabatan.metode);
                  return (
                    <Fragment key={kunciJabatan}>
                      <TableRow className="cursor-pointer hover:bg-muted/40" onClick={() => toggle(kunciJabatan)}>
                        <TableCell colSpan={4} className="py-2.5 pl-10">
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2 font-medium">
                              {bukaJabatan ? (
                                <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
                              ) : (
                                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                              )}
                              <Briefcase className="size-4 shrink-0 text-muted-foreground" />
                              {jabatan.nama}
                              <BadgeStatusKegiatan status={jabatan.status} />
                              {jabatan.status !== "berlangsung" && (
                                <span className="text-xs font-normal text-muted-foreground">
                                  {jabatan.status === "final" ? "— penilaian sudah ditutup" : "— penilaian belum dibuka"}
                                </span>
                              )}
                            </div>
                            <BadgeRingkas {...ringkasJabatan} />
                          </div>
                        </TableCell>
                      </TableRow>

                      {bukaJabatan &&
                        jabatan.metode.map((metode) => (
                          <TableRow key={metode.id} className="hover:bg-muted/40">
                            <TableCell colSpan={4} className="p-0">
                              <Link
                                href={`/penilaian/jabatan/${jabatan.id}/metode/${metode.id}`}
                                className="flex items-center justify-between gap-3 py-2.5 pl-16 pr-6"
                              >
                                <div className="flex items-center gap-2 text-muted-foreground">
                                  <ClipboardList className="size-4 shrink-0" />
                                  <span className="text-foreground">{metode.nama}</span>
                                </div>
                                <div className="flex items-center gap-3">
                                  <BadgeRingkas selesai={metode.selesai} total={metode.total} />
                                  <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
                                </div>
                              </Link>
                            </TableCell>
                          </TableRow>
                        ))}
                    </Fragment>
                  );
                })}
            </Fragment>
          );
        })}
      </TableBody>
    </Table>
  );
}
