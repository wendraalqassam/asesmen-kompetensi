"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ajukanDokumenTtdAction } from "@/features/dokumen/actions";

export function TombolAjukanTtd({ kegiatanId, kegiatanJabatanId }: { kegiatanId: string; kegiatanJabatanId: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function ajukan() {
    setError(null);
    startTransition(async () => {
      const hasil = await ajukanDokumenTtdAction(kegiatanId, kegiatanJabatanId);
      if (!hasil.ok) {
        setError(hasil.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button variant="outline" size="sm" onClick={ajukan} disabled={pending}>
        <Send className="size-4" /> {pending ? "Mengajukan..." : "Ajukan Tanda Tangan"}
      </Button>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
