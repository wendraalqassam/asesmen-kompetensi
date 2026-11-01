"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { simpanPengaturanWaAction } from "@/features/notifikasi/actions";

export function PemilihProviderWa({ awal }: { awal: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function pilih(provider: string) {
    setError(null);
    startTransition(async () => {
      const hasil = await simpanPengaturanWaAction(provider);
      if (!hasil.ok) {
        setError(hasil.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <Select defaultValue={awal} onValueChange={pilih} disabled={pending}>
        <SelectTrigger className="w-64">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="official">Official — WhatsApp Business Cloud API</SelectItem>
          <SelectItem value="wwebjs">Non-official — whatsapp-web.js (scan QR)</SelectItem>
        </SelectContent>
      </Select>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
