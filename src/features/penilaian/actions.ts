"use server";

import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import type { HasilAksi } from "@/lib/types";
import { sesiAktif } from "@/server/sesi";
import { simpanPenilaian, submitPenilaian } from "@/features/penilaian/service";

export async function simpanPenilaianAction(input: {
  penugasanId: string;
  kompetensiId: number;
  evidence: string;
  indikator: string;
  skalaNilaiOpsiId: string;
}): Promise<HasilAksi> {
  const { id: actorId, role } = await sesiAktif();
  if (!actorId) return { ok: false, error: "Sesi tidak valid — silakan masuk kembali" };

  try {
    await simpanPenilaian(input, actorId, role);
  } catch (err) {
    const pesan = err instanceof ZodError ? err.issues[0]?.message : err instanceof Error ? err.message : undefined;
    return { ok: false, error: pesan ?? "Gagal menyimpan penilaian" };
  }
  revalidatePath(`/penilaian/${input.penugasanId}`);
  revalidatePath("/penilaian", "layout");
  return { ok: true };
}

export async function submitPenilaianAction(penugasanId: string): Promise<HasilAksi> {
  const { id: actorId, role } = await sesiAktif();
  if (!actorId) return { ok: false, error: "Sesi tidak valid — silakan masuk kembali" };

  try {
    await submitPenilaian(penugasanId, actorId, role);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Gagal submit penilaian" };
  }
  revalidatePath(`/penilaian/${penugasanId}`);
  revalidatePath("/penilaian", "layout");
  return { ok: true };
}
