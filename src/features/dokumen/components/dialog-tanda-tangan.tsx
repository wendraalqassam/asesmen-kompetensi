"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileSignature } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { tandaTanganiDokumenAction } from "@/features/dokumen/actions";

export function DialogTandaTangan({ dokumenId, namaFile }: { dokumenId: string; namaFile: string }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sukses, setSukses] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();

  function kirim(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const hasil = await tandaTanganiDokumenAction(dokumenId, {
        password: String(formData.get("password") ?? ""),
        catatan: String(formData.get("catatan") ?? "") || undefined,
      });
      if (!hasil.ok) {
        setError(hasil.error);
        return;
      }
      setSukses(hasil.kodeVerifikasi ?? null);
      formRef.current?.reset();
      router.refresh();
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) setSukses(null);
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm">
          <FileSignature className="size-4" /> Tinjau & Tandatangani
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tandatangani Dokumen</DialogTitle>
          <DialogDescription>{namaFile}</DialogDescription>
        </DialogHeader>

        {sukses ? (
          <div className="flex flex-col gap-2 text-sm">
            <p className="text-primary">Dokumen berhasil ditandatangani.</p>
            <p className="text-muted-foreground">
              Kode verifikasi: <span className="font-mono">{sukses}</span>
            </p>
          </div>
        ) : (
          <form ref={formRef} action={kirim} className="flex flex-col gap-4">
            <p className="text-xs text-muted-foreground">
              Masukkan kembali password Anda untuk mengonfirmasi tanda tangan — ini menegaskan bahwa Andalah
              yang menyetujui dokumen ini, bukan sesi yang tertinggal terbuka.
            </p>
            <div className="flex flex-col gap-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" name="password" type="password" required />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="catatan">Catatan (opsional)</Label>
              <Textarea id="catatan" name="catatan" rows={2} />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <DialogFooter>
              <Button type="submit" disabled={pending}>
                {pending ? "Menandatangani..." : "Tandatangani"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
