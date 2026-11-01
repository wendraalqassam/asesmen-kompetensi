"use server";

import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { formDataKeObjek } from "@/lib/form-data";
import { adalahAdmin, type HasilAksi, type Role } from "@/lib/types";
import { sesiAktif } from "@/server/sesi";
import { buatPengguna, hapusPengguna, resetPasswordPengguna, ubahPengguna } from "@/features/pengguna/service";

async function pastikanAdmin(): Promise<
  { ok: true; actorId: string; actorRole: Role } | { ok: false; error: string }
> {
  const { id, role } = await sesiAktif();
  if (!adalahAdmin(role) || !id) return { ok: false, error: "Hanya admin yang dapat mengelola pengguna" };
  return { ok: true, actorId: id, actorRole: role };
}

function pesanError(err: unknown, fallback: string) {
  if (err instanceof ZodError) return err.issues[0]?.message ?? fallback;
  if (err instanceof Error) return err.message;
  return fallback;
}

export async function buatPenggunaAction(formData: FormData): Promise<HasilAksi> {
  const sesi = await pastikanAdmin();
  if (!sesi.ok) return sesi;
  try {
    await buatPengguna(formDataKeObjek(formData), sesi.actorId, sesi.actorRole);
  } catch (err) {
    return { ok: false, error: pesanError(err, "Gagal membuat pengguna") };
  }
  revalidatePath("/pengguna");
  return { ok: true };
}

export async function ubahPenggunaAction(
  userId: string,
  input: { role?: string; isActive?: boolean; nama?: string; username?: string; email?: string } | FormData,
): Promise<HasilAksi> {
  const sesi = await pastikanAdmin();
  if (!sesi.ok) return sesi;
  try {
    const data = input instanceof FormData ? formDataKeObjek(input) : input;
    await ubahPengguna(userId, data, sesi.actorId, sesi.actorRole);
  } catch (err) {
    return { ok: false, error: pesanError(err, "Gagal mengubah pengguna") };
  }
  revalidatePath("/pengguna");
  return { ok: true };
}

export async function hapusPenggunaAction(userId: string): Promise<HasilAksi> {
  const sesi = await pastikanAdmin();
  if (!sesi.ok) return sesi;
  try {
    await hapusPengguna(userId, sesi.actorId);
  } catch (err) {
    return { ok: false, error: pesanError(err, "Gagal menghapus pengguna") };
  }
  revalidatePath("/pengguna");
  return { ok: true };
}

export async function resetPasswordAction(userId: string, formData: FormData): Promise<HasilAksi> {
  const sesi = await pastikanAdmin();
  if (!sesi.ok) return sesi;
  try {
    await resetPasswordPengguna(userId, formDataKeObjek(formData), sesi.actorId);
  } catch (err) {
    return { ok: false, error: pesanError(err, "Gagal mereset password") };
  }
  return { ok: true };
}
