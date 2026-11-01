"use server";

import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { type HasilAksi } from "@/lib/types";
import { sesiAktif } from "@/server/sesi";
import { ubahKamusKompetensi } from "@/features/kamus-kompetensi/service";
import type { UbahKamusKompetensiInput } from "@/features/kamus-kompetensi/schema";

function pesanError(err: unknown, fallback: string) {
  if (err instanceof ZodError) return err.issues[0]?.message ?? fallback;
  if (err instanceof Error) return err.message;
  return fallback;
}

export async function ubahKamusKompetensiAction(
  id: number,
  payload: UbahKamusKompetensiInput,
): Promise<HasilAksi> {
  const { id: actorId, role } = await sesiAktif();
  if ((role !== "admin" && role !== "super_admin") || !actorId) {
    return { ok: false, error: "Hanya pengguna dengan peran Admin yang dapat mengubah master data Kamus Kompetensi" };
  }

  try {
    await ubahKamusKompetensi(id, payload, actorId);
  } catch (err) {
    return { ok: false, error: pesanError(err, "Gagal memperbarui kamus kompetensi") };
  }

  revalidatePath("/kamus-kompetensi");
  revalidatePath("/master");
  return { ok: true };
}

