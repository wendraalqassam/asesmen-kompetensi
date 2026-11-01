"use server";

import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { sesiAktif } from "@/server/sesi";
import { hapusSkalaNilai, simpanSkalaNilai } from "@/features/nilai-indikator/service";
import { adalahAdmin } from "@/lib/types";

type HasilSimpan = { ok: true; skalaNilaiId: string } | { ok: false; error: string };
type HasilHapus = { ok: true; kompetensiTerlepas: string[] } | { ok: false; error: string };

function pesanError(err: unknown, fallback: string) {
  if (err instanceof ZodError) return err.issues[0]?.message ?? fallback;
  if (err instanceof Error) return err.message;
  return fallback;
}

export async function simpanSkalaNilaiAction(
  kegiatanId: string,
  kegiatanJabatanId: string,
  skalaNilaiId: string | null,
  input: { nama: string; opsi: { id?: string; label: string; skor: number; urutan: number }[]; kompetensiIds: number[] },
): Promise<HasilSimpan> {
  const { id: actorId, role } = await sesiAktif();
  if (!adalahAdmin(role) || !actorId) {
    return { ok: false, error: "Hanya admin yang dapat mengubah nilai indikator" };
  }

  try {
    const skala = await simpanSkalaNilai(kegiatanJabatanId, skalaNilaiId, input, actorId);
    revalidatePath(`/kegiatan/${kegiatanId}/jabatan/${kegiatanJabatanId}`, "layout");
    return { ok: true, skalaNilaiId: skala.id };
  } catch (err) {
    return { ok: false, error: pesanError(err, "Gagal menyimpan Skala Nilai") };
  }
}

export async function hapusSkalaNilaiAction(
  kegiatanId: string,
  kegiatanJabatanId: string,
  skalaNilaiId: string,
): Promise<HasilHapus> {
  const { id: actorId, role } = await sesiAktif();
  if (!adalahAdmin(role) || !actorId) {
    return { ok: false, error: "Hanya admin yang dapat mengubah nilai indikator" };
  }

  try {
    const hasil = await hapusSkalaNilai(skalaNilaiId, actorId);
    revalidatePath(`/kegiatan/${kegiatanId}/jabatan/${kegiatanJabatanId}`, "layout");
    return { ok: true, ...hasil };
  } catch (err) {
    return { ok: false, error: pesanError(err, "Gagal menghapus Skala Nilai") };
  }
}
