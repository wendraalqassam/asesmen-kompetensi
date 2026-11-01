"use client";

import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { kirimUjiEmailAction, kirimUjiWhatsappAction } from "@/features/notifikasi/actions";
import type { HasilAksi } from "@/lib/types";

export function FormUjiKirim({ kanal }: { kanal: "email" | "whatsapp" }) {
  const [error, setError] = useState<string | null>(null);
  const [sukses, setSukses] = useState(false);
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  function kirim(formData: FormData) {
    setError(null);
    setSukses(false);
    startTransition(async () => {
      const aksi = kanal === "email" ? kirimUjiEmailAction : kirimUjiWhatsappAction;
      const hasil: HasilAksi = await aksi(formData);
      if (!hasil.ok) {
        setError(hasil.error);
        return;
      }
      setSukses(true);
      formRef.current?.reset();
    });
  }

  return (
    <form ref={formRef} action={kirim} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <Input
          name="penerima"
          placeholder={kanal === "email" ? "tujuan@contoh.com" : "6281234567890"}
          className="max-w-xs"
          required
        />
        <Button type="submit" variant="outline" disabled={pending}>
          {pending ? "Mengirim..." : "Kirim Uji"}
        </Button>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {sukses && <p className="text-sm text-primary">Terkirim.</p>}
    </form>
  );
}
