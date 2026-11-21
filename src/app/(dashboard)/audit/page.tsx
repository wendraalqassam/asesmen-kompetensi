import { ScrollText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TableEmptyState } from "@/components/shared/table-empty-state";
import { PaginationNav } from "@/components/shared/pagination-nav";
import { ubahQuery } from "@/lib/query-string";
import { daftarAuditLogPaged, opsiFilterAudit } from "@/features/audit/queries";
import { ToolbarAuditLog } from "@/features/audit/components/toolbar-audit-log";

const FORMAT_WAKTU = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

export default async function AuditLogPage({
  searchParams,
}: {
  searchParams: Promise<{
    cari?: string;
    entitas?: string;
    aksi?: string;
    userId?: string;
    halaman?: string;
    perHalaman?: string;
  }>;
}) {
  const sp = await searchParams;
  const halaman = Math.max(1, Number(sp.halaman) || 1);
  const ukuranHalaman = Number(sp.perHalaman) || 20;

  const [paged, filterOpsi] = await Promise.all([
    daftarAuditLogPaged({
      cari: sp.cari,
      entitas: sp.entitas,
      aksi: sp.aksi,
      userId: sp.userId,
      halaman,
      ukuranHalaman,
    }),
    opsiFilterAudit(),
  ]);

  const { data: log, total, totalHalaman } = paged;
  const buatHref = (override: Record<string, string | number | undefined>) => ubahQuery(sp, override);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Audit Log</h1>
        <p className="text-sm text-muted-foreground">
          Riwayat aktivitas pengguna dan perubahan data di dalam sistem.
        </p>
      </div>

      <Card className="py-0 gap-0">
        <ToolbarAuditLog
          daftarEntitas={filterOpsi.daftarEntitas}
          daftarAksi={filterOpsi.daftarAksi}
          daftarPengguna={filterOpsi.daftarPengguna}
          totalData={total}
        />

        <CardContent className="p-0">
          {log.length === 0 ? (
            <TableEmptyState icon={ScrollText}>
              {sp.cari || sp.entitas || sp.aksi || sp.userId
                ? "Tidak ada aktivitas audit yang cocok dengan filter saat ini."
                : "Belum ada aktivitas tercatat."}
            </TableEmptyState>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30">
                    <TableHead className="w-12 text-center pl-6">No.</TableHead>
                    <TableHead>Waktu</TableHead>
                    <TableHead>Pengguna</TableHead>
                    <TableHead>Aksi</TableHead>
                    <TableHead>Entitas</TableHead>
                    <TableHead className="pr-6">Detail</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {log.map((l, idx) => {
                    const nomorBaris = (halaman - 1) * paged.ukuranHalaman + idx + 1;
                    return (
                      <TableRow key={l.id.toString()}>
                        <TableCell className="pl-6 text-center font-mono text-xs text-muted-foreground">
                          {nomorBaris}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                          {FORMAT_WAKTU.format(l.createdAt)}
                        </TableCell>
                        <TableCell className="font-medium text-xs sm:text-sm">
                          {l.user?.nama ?? "Sistem"}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="font-mono text-xs">
                            {l.aksi}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          <span className="font-medium text-foreground">{l.entitas}</span>
                          {l.entitasId && (
                            <span className="font-mono text-xs text-muted-foreground">
                              {" "}
                              #{l.entitasId.slice(0, 8)}
                            </span>
                          )}
                        </TableCell>
                        <TableCell
                          className="max-w-xs truncate pr-6 font-mono text-xs text-muted-foreground"
                          title={l.detail ? JSON.stringify(l.detail) : undefined}
                        >
                          {l.detail ? JSON.stringify(l.detail) : "-"}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              <PaginationNav
                halaman={halaman}
                totalHalaman={totalHalaman}
                buatHref={(h) => buatHref({ halaman: h })}
              />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
