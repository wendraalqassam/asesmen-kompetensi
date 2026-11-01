"use client";

import { useRef, useState, useTransition } from "react";
import { UserPlus } from "lucide-react";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { buatPenggunaAction } from "@/features/pengguna/actions";
import type { Role } from "@/lib/types";

export function DialogBuatPengguna({ viewerRole }: { viewerRole: Role }) {
  const bolehBuatAdmin = viewerRole === "super_admin";
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [role, setRole] = useState("asesor");
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  function kirim(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const hasil = await buatPenggunaAction(formData);
      if (!hasil.ok) {
        setError(hasil.error);
        return;
      }
      formRef.current?.reset();
      setOpen(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <UserPlus className="size-4" /> Tambah Pengguna
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tambah Pengguna</DialogTitle>
          <DialogDescription>
            {bolehBuatAdmin ? "Buat akun admin, asesor, atau pimpinan baru." : "Buat akun asesor atau pimpinan baru."}
          </DialogDescription>
        </DialogHeader>
        <form ref={formRef} action={kirim} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="nama">Nama</Label>
            <Input id="nama" name="nama" placeholder="misal: Riva Pratama" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                name="username"
                placeholder="misal: riva"
                autoCapitalize="none"
                spellCheck={false}
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" placeholder="nama@instansi.go.id" required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" name="password" type="password" minLength={8} required />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="role">Peran</Label>
              {/* Select shadcn (Radix) tidak menulis ke FormData sendiri —
                  disinkronkan manual lewat hidden input. */}
              <input type="hidden" name="role" value={role} />
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger id="role" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {bolehBuatAdmin && <SelectItem value="admin">Admin</SelectItem>}
                  <SelectItem value="asesor">Asesor</SelectItem>
                  <SelectItem value="pimpinan">Pimpinan</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Menyimpan..." : "Simpan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
