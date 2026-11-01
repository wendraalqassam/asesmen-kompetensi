"use server";

import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { adalahAdmin, type HasilAksi } from "@/lib/types";
import { sesiAktif } from "@/server/sesi";
import { ajukanDokumenTtd, tandaTanganiDokumen } from "@/features/dokumen/service";

function pesanError(err: unknown, fallback: string) {
  if (err instanceof ZodError) return err.issues[0]?.message ?? fallback;
  if (err instanceof Error) return err.message;
  return fallback;
}

export async function ajukanDokumenTtdAction(kegiatanId: string, kegiatanJabatanId: string): Promise<HasilAksi> {
  const { id: actorId, role } = await sesiAktif();
  if (!adalahAdmin(role) || !actorId) return { ok: false, error: "Hanya admin yang dapat mengajukan dokumen" };

  try {
    await ajukanDokumenTtd(kegiatanJabatanId, actorId);
  } catch (err) {
    return { ok: false, error: pesanError(err, "Gagal mengajukan dokumen") };
  }
  revalidatePath(`/kegiatan/${kegiatanId}/jabatan/${kegiatanJabatanId}/rekap`);
  revalidatePath("/tanda-tangan");
  return { ok: true };
}

export async function tandaTanganiDokumenAction(
  dokumenId: string,
  input: { password: string; catatan?: string },
): Promise<HasilAksi & { kodeVerifikasi?: string }> {
  const { id: actorId, role } = await sesiAktif();
  if (role !== "pimpinan" || !actorId) return { ok: false, error: "Hanya pimpinan yang dapat menandatangani dokumen" };

  try {
    const ttd = await tandaTanganiDokumen(dokumenId, input, actorId);
    revalidatePath("/tanda-tangan");
    return { ok: true, kodeVerifikasi: ttd.kodeVerifikasi };
  } catch (err) {
    return { ok: false, error: pesanError(err, "Gagal menandatangani dokumen") };
  }
}
