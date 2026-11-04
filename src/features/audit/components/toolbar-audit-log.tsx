"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { RotateCcw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface Props {
  daftarEntitas: string[];
  daftarAksi: string[];
  daftarPengguna: { id: string; nama: string }[];
  totalData: number;
}

const DEBOUNCE_MS = 350;

export function ToolbarAuditLog({
  daftarEntitas,
  daftarAksi,
  daftarPengguna,
  totalData,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const cariUrl = searchParams.get("cari") ?? "";
  const entitasAktif = searchParams.get("entitas") ?? "semua";
  const aksiAktif = searchParams.get("aksi") ?? "semua";
  const userIdAktif = searchParams.get("userId") ?? "semua";
  const perHalamanAktif = searchParams.get("perHalaman") ?? "20";

  const [cari, setCari] = useState(cariUrl);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  function updateParam(updates: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (!v || v === "semua") params.delete(k);
      else params.set(k, v);
    }
    params.delete("halaman"); // reset ke halaman 1 setiap kali filter berubah
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function handleCariChange(val: string) {
    setCari(val);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      updateParam({ cari: val.trim() || null });
    }, DEBOUNCE_MS);
  }

  function resetSemua() {
    if (timer.current) clearTimeout(timer.current);
    setCari("");
    router.replace(pathname, { scroll: false });
  }

  const adaFilterAktif =
    cariUrl.trim() !== "" ||
    entitasAktif !== "semua" ||
    aksiAktif !== "semua" ||
    userIdAktif !== "semua";

  return (
    <div className="flex flex-col gap-3 px-5 py-4 border-b bg-muted/20">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        {/* Input Pencarian & Dropdown Filter */}
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-[230px] flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={cari}
              onChange={(e) => handleCariChange(e.target.value)}
              placeholder="Cari pengguna, aksi, entitas, atau ID..."
              className="h-9 pl-9 text-xs bg-background"
            />
          </div>

          {/* Filter Entitas */}
          <Select
            value={entitasAktif}
            onValueChange={(v) => updateParam({ entitas: v })}
          >
            <SelectTrigger className="h-9 w-[170px] text-xs bg-background">
              <SelectValue placeholder="Semua Entitas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="semua" className="text-xs">
                Semua Entitas
              </SelectItem>
              {daftarEntitas.map((e) => (
                <SelectItem key={e} value={e} className="text-xs">
                  {e}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Filter Aksi */}
          <Select
            value={aksiAktif}
            onValueChange={(v) => updateParam({ aksi: v })}
          >
            <SelectTrigger className="h-9 w-[190px] text-xs bg-background">
              <SelectValue placeholder="Semua Aksi" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="semua" className="text-xs">
                Semua Aksi
              </SelectItem>
              {daftarAksi.map((a) => (
                <SelectItem key={a} value={a} className="text-xs font-mono">
                  {a}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Filter Pengguna */}
          <Select
            value={userIdAktif}
            onValueChange={(v) => updateParam({ userId: v })}
          >
            <SelectTrigger className="h-9 w-[180px] text-xs bg-background">
              <SelectValue placeholder="Semua Pengguna" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="semua" className="text-xs">
                Semua Pengguna
              </SelectItem>
              {daftarPengguna.map((u) => (
                <SelectItem key={u.id} value={u.id} className="text-xs">
                  {u.nama}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {adaFilterAktif && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={resetSemua}
              className="h-9 px-2.5 text-xs text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="size-3.5 mr-1" />
              Reset
            </Button>
          )}
        </div>

        {/* Ukuran Halaman & Total Aktivitas */}
        <div className="flex items-center gap-2.5 shrink-0 text-xs text-muted-foreground">
          <span>Total: <strong className="text-foreground tabular-nums">{totalData}</strong> log</span>
          <Select
            value={perHalamanAktif}
            onValueChange={(v) => updateParam({ perHalaman: v === "20" ? null : v })}
          >
            <SelectTrigger className="h-8 w-[110px] text-xs bg-background">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="20" className="text-xs">20 / hal</SelectItem>
              <SelectItem value="50" className="text-xs">50 / hal</SelectItem>
              <SelectItem value="100" className="text-xs">100 / hal</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}
