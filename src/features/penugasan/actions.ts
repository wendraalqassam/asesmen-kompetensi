"use server";

import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { adalahAdmin, type HasilAksi } from "@/lib/types";
import { sesiAktif } from "@/server/sesi";
import {
  tugaskanAsesor,
  previewImportPlotting,
  importPlottingBanyak,
  type BarisPreviewImportPlotting,
  type BarisImportPlottingPayload,
} from "@/features/penugasan/service";

async function pastikanAdmin(): Promise<{ ok: true; actorId: string } | { ok: false; error: string }> {
  const { id, role } = await sesiAktif();
  if (!adalahAdmin(role) || !id) return { ok: false, error: "Hanya admin yang dapat mengatur plotting asesor" };
  return { ok: true, actorId: id };
}

// /kegiatan bisa diakses admin & pimpinan (lihat server/rbac.ts), tapi
// plotting asesor tetap khusus admin — dicek ulang di sini (defense in
// depth, jangan cuma andalkan RBAC halaman).
export async function tugaskanAsesorAction(input: {
  kegiatanId: string;
  kegiatanJabatanId: string;
  kegiatanPesertaId: string;
  metodeId: number;
  asesorId: string;
}): Promise<HasilAksi> {
  const sesi = await pastikanAdmin();
  if (!sesi.ok) return sesi;

  try {
    await tugaskanAsesor(input, sesi.actorId);
  } catch (err) {
    const pesan = err instanceof ZodError ? err.issues[0]?.message : err instanceof Error ? err.message : undefined;
    return { ok: false, error: pesan ?? "Gagal menetapkan asesor" };
  }
  revalidatePath(`/kegiatan/${input.kegiatanId}/jabatan/${input.kegiatanJabatanId}/plotting`);
  revalidatePath("/penilaian", "layout");
  return { ok: true };
}

type HasilPreviewPlotting = { ok: true; baris: BarisPreviewImportPlotting[] } | { ok: false; error: string };

/**
 * Baca & validasi file Excel plotting asesor yang diunggah — pratinjau sebelum disimpan.
 */
export async function previewImportPlottingAction(
  kegiatanJabatanId: string,
  formData: FormData,
): Promise<HasilPreviewPlotting> {
  const sesi = await pastikanAdmin();
  if (!sesi.ok) return sesi;

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "Pilih file Excel (.xlsx) terlebih dahulu" };
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const baris = await previewImportPlotting(kegiatanJabatanId, buffer);
    return { ok: true, baris };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Gagal membaca file Excel" };
  }
}

type HasilImportPlotting =
  | { ok: true; hasil: { totalPeserta: number; totalPenugasan: number } }
  | { ok: false; error: string };

/**
 * Terapkan hasil import plotting asesor massal ke database.
 */
export async function importPlottingBanyakAction(
  kegiatanId: string,
  kegiatanJabatanId: string,
  baris: BarisImportPlottingPayload[],
): Promise<HasilImportPlotting> {
  const sesi = await pastikanAdmin();
  if (!sesi.ok) return sesi;

  try {
    const hasil = await importPlottingBanyak(kegiatanJabatanId, baris, sesi.actorId);
    revalidatePath(`/kegiatan/${kegiatanId}/jabatan/${kegiatanJabatanId}/plotting`);
    revalidatePath("/penilaian", "layout");
    return { ok: true, hasil };
  } catch (err) {
    const pesan = err instanceof ZodError ? err.issues[0]?.message : err instanceof Error ? err.message : undefined;
    return { ok: false, error: pesan ?? "Gagal mengimpor plotting asesor" };
  }
}
