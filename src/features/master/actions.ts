"use server";

import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { adalahAdmin, type HasilAksi } from "@/lib/types";
import { sesiAktif } from "@/server/sesi";
import {
  buatKompetensi,
  simpanBobotDefault,
  simpanSkalaNilaiDefault,
  ubahStatusKompetensi,
} from "@/features/master/service";

async function pastikanAdmin(): Promise<{ ok: true; actorId: string } | { ok: false; error: string }> {
  const { id, role } = await sesiAktif();
  if (!adalahAdmin(role) || !id) return { ok: false, error: "Hanya admin yang dapat mengubah master data" };
  return { ok: true, actorId: id };
}

export async function simpanBobotDefaultAction(
  sel: { metodeId: number; kompetensiId: number; bobot: number }[],
  level?: { kompetensiId: number; levelStandar: number | null }[],
): Promise<HasilAksi> {
  const sesi = await pastikanAdmin();
  if (!sesi.ok) return sesi;
  try {
    await simpanBobotDefault({ sel, level }, sesi.actorId);
  } catch (err) {
    const pesan = err instanceof ZodError ? err.issues[0]?.message : err instanceof Error ? err.message : undefined;
    return { ok: false, error: pesan ?? "Gagal menyimpan bobot default" };
  }
  revalidatePath("/master");
  return { ok: true };
}

export async function buatKompetensiAction(formData: FormData): Promise<HasilAksi> {
  const sesi = await pastikanAdmin();
  if (!sesi.ok) return sesi;
  try {
    await buatKompetensi(
      { kode: formData.get("kode"), nama: formData.get("nama"), kategori: formData.get("kategori") },
      sesi.actorId,
    );
  } catch (err) {
    const pesan = err instanceof ZodError ? err.issues[0]?.message : err instanceof Error ? err.message : undefined;
    return { ok: false, error: pesan ?? "Gagal menambah kompetensi" };
  }
  revalidatePath("/master");
  return { ok: true };
}

export async function ubahStatusKompetensiAction(id: number, aktif: boolean): Promise<HasilAksi> {
  const sesi = await pastikanAdmin();
  if (!sesi.ok) return sesi;
  try {
    await ubahStatusKompetensi(id, aktif, sesi.actorId);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Gagal mengubah status kompetensi" };
  }
  revalidatePath("/master");
  return { ok: true };
}

export async function simpanSkalaNilaiDefaultAction(input: {
  nama: string;
  opsi: { id?: string; label: string; skor: number; urutan: number }[];
}): Promise<HasilAksi> {
  const sesi = await pastikanAdmin();
  if (!sesi.ok) return sesi;
  try {
    await simpanSkalaNilaiDefault(input, sesi.actorId);
  } catch (err) {
    const pesan = err instanceof ZodError ? err.issues[0]?.message : err instanceof Error ? err.message : undefined;
    return { ok: false, error: pesan ?? "Gagal menyimpan Skala Nilai default" };
  }
  revalidatePath("/master");
  return { ok: true };
}
