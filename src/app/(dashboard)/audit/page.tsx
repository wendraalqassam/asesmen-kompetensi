import Link from "next/link";
import { ScrollText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TableEmptyState } from "@/components/shared/table-empty-state";
import { daftarAuditLog, daftarEntitasAudit } from "@/features/audit/queries";
import { cn } from "@/lib/utils";

const FORMAT_WAKTU = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" });

export default async function AuditLogPage({
  searchParams,
}: {
  searchParams: Promise<{ entitas?: string }>;
}) {
  const { entitas } = await searchParams;
  const [log, daftarEntitas] = await Promise.all([daftarAuditLog(entitas), daftarEntitasAudit()]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Audit Log</h1>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link
          href="/audit"
          className={cn(
            "rounded-full border px-3 py-1 text-xs transition-colors",
            !entitas ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:bg-muted",
          )}
        >
          Semua
        </Link>
        {daftarEntitas.map((e) => (
          <Link
            key={e}
            href={`/audit?entitas=${encodeURIComponent(e)}`}
            className={cn(
              "rounded-full border px-3 py-1 text-xs transition-colors",
              entitas === e ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:bg-muted",
            )}
          >
            {e}
          </Link>
        ))}
      </div>

      <Card>
        <CardContent className="p-0">
          {log.length === 0 ? (
            <TableEmptyState icon={ScrollText}>Belum ada aktivitas tercatat.</TableEmptyState>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Waktu</TableHead>
                  <TableHead>Pengguna</TableHead>
                  <TableHead>Aksi</TableHead>
                  <TableHead>Entitas</TableHead>
                  <TableHead className="pr-6">Detail</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {log.map((l) => (
                  <TableRow key={l.id.toString()}>
                    <TableCell className="pl-6 whitespace-nowrap text-muted-foreground">
                      {FORMAT_WAKTU.format(l.createdAt)}
                    </TableCell>
                    <TableCell>{l.user?.nama ?? "Sistem"}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-mono">
                        {l.aksi}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {l.entitas}
                      {l.entitasId && <span className="font-mono text-xs"> #{l.entitasId.slice(0, 8)}</span>}
                    </TableCell>
                    <TableCell className="max-w-xs truncate pr-6 font-mono text-xs text-muted-foreground">
                      {l.detail ? JSON.stringify(l.detail) : "-"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
