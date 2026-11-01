"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { TableCell, TableRow } from "@/components/ui/table";
import { hapusPenggunaAction, ubahPenggunaAction } from "@/features/pengguna/actions";
import { DialogResetPassword } from "@/features/pengguna/components/dialog-reset-password";
import { DialogEditPengguna } from "@/features/pengguna/components/dialog-edit-pengguna";
import type { Role } from "@/lib/types";

interface Props {
  userId: string;
  nama: string;
  username: string;
  email: string;
  role: Role;
  isActive: boolean;
  diriSendiri: boolean;
  /** Role akun yang sedang login — menentukan opsi peran apa saja yang boleh ditetapkan. */
  viewerRole: Role;
}

const LABEL_ROLE: Record<Role, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  asesor: "Asesor",
  pimpinan: "Pimpinan",
};

const ROLE_BISA_DIPILIH: Role[] = ["admin", "asesor", "pimpinan"]; // super_admin tak pernah bisa ditetapkan lewat UI

export function BarisPengguna({ userId, nama, username, email, role, isActive, diriSendiri, viewerRole }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [hapusPending, startHapusTransition] = useTransition();
  const [dialogHapusTerbuka, setDialogHapusTerbuka] = useState(false);
  const router = useRouter();

  const terproteksi = role === "super_admin"; // tidak bisa dinonaktifkan/dihapus/diubah rolenya
  // Non-super-admin tidak boleh MEMPROMOSIKAN pengguna jadi admin — tapi kalau baris ini
  // sudah admin, opsi "Admin" tetap ditampilkan supaya nilai saat ini bisa dirender & tetap
  // bisa diturunkan ke asesor/pimpinan.
  const opsiRole = ROLE_BISA_DIPILIH.filter((r) => r !== "admin" || role === "admin" || viewerRole === "super_admin");

  function ubah(roleBaru: Role, isActiveBaru: boolean) {
    setError(null);
    startTransition(async () => {
      const hasil = await ubahPenggunaAction(userId, { role: roleBaru, isActive: isActiveBaru });
      if (!hasil.ok) {
        setError(hasil.error);
        return;
      }
      router.refresh();
    });
  }

  function hapus() {
    setError(null);
    startHapusTransition(async () => {
      const hasil = await hapusPenggunaAction(userId);
      if (!hasil.ok) {
        setError(hasil.error);
        setDialogHapusTerbuka(false);
        return;
      }
      router.refresh();
    });
  }

  return (
    <TableRow>
      <TableCell className="pl-6 font-medium">
        {nama}
        {diriSendiri && <span className="ml-1.5 text-xs text-muted-foreground">(Anda)</span>}
      </TableCell>
      <TableCell>
        <code className="rounded bg-muted px-1.5 py-0.5 text-xs font-medium text-foreground">
          {username}
        </code>
      </TableCell>
      <TableCell className="text-muted-foreground">{email}</TableCell>
      <TableCell>
        {terproteksi ? (
          <Badge variant="outline" title="Peran super admin hanya bisa diubah lewat konfigurasi server">
            {LABEL_ROLE.super_admin}
          </Badge>
        ) : (
          <Select value={role} onValueChange={(v) => ubah(v as Role, isActive)} disabled={pending}>
            <SelectTrigger className="h-8 w-32 text-xs">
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
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-2">
          <Switch
            checked={isActive}
            disabled={terproteksi || diriSendiri || pending}
            onCheckedChange={(v) => ubah(role, v)}
            title={
              terproteksi
                ? "Akun super admin tidak dapat dinonaktifkan"
                : diriSendiri
                  ? "Tidak bisa menonaktifkan akun sendiri"
                  : undefined
            }
          />
          <span className="text-xs text-muted-foreground">{isActive ? "Aktif" : "Nonaktif"}</span>
        </div>
        {error && <p className="text-xs text-destructive">{error}</p>}
      </TableCell>
      <TableCell className="pr-6">
        <div className="flex items-center justify-end gap-1">
          <DialogEditPengguna
            userId={userId}
            nama={nama}
            username={username}
            email={email}
            role={role}
            isActive={isActive}
            viewerRole={viewerRole}
            diriSendiri={diriSendiri}
          />
          <DialogResetPassword userId={userId} nama={nama} />
          {!terproteksi && (
            <Dialog open={dialogHapusTerbuka} onOpenChange={setDialogHapusTerbuka}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="icon" disabled={diriSendiri} title="Hapus pengguna">
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Hapus Pengguna?</DialogTitle>
                  <DialogDescription>
                    Akun <strong>{nama}</strong> ({email}) akan dihapus permanen. Ditolak bila pengguna ini sudah
                    melakukan penilaian, masih punya penugasan aktif sebagai asesor, atau sudah menandatangani
                    dokumen — nonaktifkan saja akun tersebut untuk kasus itu.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button variant="destructive" onClick={hapus} disabled={hapusPending}>
                    {hapusPending ? "Menghapus..." : "Ya, Hapus"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
}
