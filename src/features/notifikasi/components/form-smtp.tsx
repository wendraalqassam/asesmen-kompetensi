"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { simpanPengaturanSmtpAction } from "@/features/notifikasi/actions";
import type { SmtpSetting } from "@/features/notifikasi/schema";

export function FormSmtp({ awal }: { awal: SmtpSetting }) {
  const [error, setError] = useState<string | null>(null);
  const [sukses, setSukses] = useState(false);
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();

  function kirim(formData: FormData) {
    setError(null);
    setSukses(false);
    startTransition(async () => {
      const hasil = await simpanPengaturanSmtpAction(formData);
      if (!hasil.ok) {
        setError(hasil.error);
        return;
      }
      setSukses(true);
      router.refresh();
    });
  }

  return (
    <form ref={formRef} action={kirim} className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="host">SMTP Host</Label>
          <Input id="host" name="host" defaultValue={awal.host} placeholder="smtp.gmail.com" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="port">Port</Label>
          <Input id="port" name="port" type="number" defaultValue={awal.port} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="user">Username</Label>
          <Input id="user" name="user" defaultValue={awal.user} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="pass">Password / App Password</Label>
          <Input id="pass" name="pass" type="password" defaultValue={awal.pass} placeholder="●●●●●●●●" />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="from">Alamat Pengirim</Label>
        <Input id="from" name="from" defaultValue={awal.from} placeholder="Penilaian Kompetensi <no-reply@instansi.go.id>" />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <Checkbox name="secure" defaultChecked={awal.secure} />
        Gunakan koneksi TLS langsung (secure) — nonaktifkan utk STARTTLS di port 587
      </label>

      {error && <p className="text-sm text-destructive">{error}</p>}
      {sukses && <p className="text-sm text-primary">Pengaturan SMTP tersimpan.</p>}

      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Menyimpan..." : "Simpan Pengaturan SMTP"}
      </Button>
    </form>
  );
}
