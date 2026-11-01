"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil } from "lucide-react";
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
import { ubahPenggunaAction } from "@/features/pengguna/actions";
import type { Role } from "@/lib/types";

interface Props {
  userId: string;
  nama: string;
  username: string;
  email: string;
  role: Role;
  isActive: boolean;
  viewerRole: Role;
  diriSendiri: boolean;
}

const LABEL_ROLE: Record<Role, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  asesor: "Asesor",
  pimpinan: "Pimpinan",
};

const ROLE_BISA_DIPILIH: Role[] = ["admin", "asesor", "pimpinan"];

export function DialogEditPengguna({
  userId,
  nama: namaAwal,
  username: usernameAwal,
  email: emailAwal,
  role: roleAwal,
  isActive,
  viewerRole,
  diriSendiri,
}: Props) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nama, setNama] = useState(namaAwal);
  const [username, setUsername] = useState(usernameAwal);
  const [email, setEmail] = useState(emailAwal);
  const [role, setRole] = useState<Role>(roleAwal);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const terproteksi = roleAwal === "super_admin";
  const opsiRole = ROLE_BISA_DIPILIH.filter(
    (r) => r !== "admin" || roleAwal === "admin" || viewerRole === "super_admin",
  );

  function resetForm() {
    setNama(namaAwal);
    setUsername(usernameAwal);
    setEmail(emailAwal);
    setRole(roleAwal);
    setError(null);
  }

  function kirim(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const payload: {
        nama: string;
        username: string;
        email: string;
        role?: Role;
        isActive: boolean;
      } = {
        nama,
        username,
        email,
        isActive,
      };

      if (!terproteksi) {
        payload.role = role;
      }

      const hasil = await ubahPenggunaAction(userId, payload);
      if (!hasil.ok) {
        setError(hasil.error);
        return;
      }

      setOpen(false);
      router.refresh();
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (v) resetForm();
      }}
    >
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" title="Edit Pengguna">
          <Pencil className="size-4 text-muted-foreground hover:text-foreground" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Pengguna</DialogTitle>
          <DialogDescription>
            Ubah nama, username login, email, atau peran akun {namaAwal}.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={kirim} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor={`edit-nama-${userId}`}>Nama Lengkap</Label>
            <Input
              id={`edit-nama-${userId}`}
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor={`edit-username-${userId}`}>Username</Label>
              <Input
                id={`edit-username-${userId}`}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoCapitalize="none"
                spellCheck={false}
                required
              />
              <span className="text-[11px] text-muted-foreground">Dipakai untuk login ke aplikasi</span>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor={`edit-email-${userId}`}>Email</Label>
              <Input
                id={`edit-email-${userId}`}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <span className="text-[11px] text-muted-foreground">Untuk kontak dan notifikasi</span>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor={`edit-role-${userId}`}>Peran (Role)</Label>
            {terproteksi ? (
              <Input
                id={`edit-role-${userId}`}
                value={LABEL_ROLE.super_admin}
                disabled
                className="bg-muted text-muted-foreground"
              />
            ) : (
              <Select value={role} onValueChange={(v) => setRole(v as Role)} disabled={diriSendiri && roleAwal === "admin"}>
                <SelectTrigger id={`edit-role-${userId}`} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {opsiRole.map((r) => (
                    <SelectItem key={r} value={r}>
                      {LABEL_ROLE[r]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>
              Batal
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

