"use server";

import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { adalahAdmin, type HasilAksi } from "@/lib/types";
import { sesiAktif } from "@/server/sesi";
import {
  importSkorApkBanyak,
  previewImportSkorApk,
  simpanSkorApk,
  type BarisPreviewImportApk,
  type HasilImportSkorApkBanyak,
} from "@/features/apk/service";

async function pastikanAdmin(): Promise<{ ok: true; actorId: string } | { ok: false; error: string }> {
  const { id, role } = await sesiAktif();
  if (!adalahAdmin(role) || !id) return { ok: false, error: "Hanya admin yang dapat menginput skor Asesmen Prediksi Kompetensi" };
  return { ok: true, actorId: id };
}

export async function simpanSkorApkAction(
  kegiatanId: string,
  kegiatanJabatanId: string,
  kegiatanPesertaId: string,
  input: { kompetensiId: number; skor: number }[],
): Promise<HasilAksi> {
  const sesi = await pastikanAdmin();
  if (!sesi.ok) return sesi;

  try {
    await simpanSkorApk(kegiatanPesertaId, input, sesi.actorId);
  } catch (err) {
    const pesan = err instanceof ZodError ? err.issues[0]?.message : err instanceof Error ? err.message : undefined;
    return { ok: false, error: pesan ?? "Gagal menyimpan skor Asesmen Prediksi Kompetensi" };
  }
  revalidatePath(`/kegiatan/${kegiatanId}/jabatan/${kegiatanJabatanId}/apk`);
  revalidatePath(`/kegiatan/${kegiatanId}/jabatan/${kegiatanJabatanId}/rekap`);
  return { ok: true };
}

type HasilPreview = { ok: true; baris: BarisPreviewImportApk[] } | { ok: false; error: string };

/** Baca & validasi file Excel APK yang diunggah — pratinjau. */
export async function previewImportSkorApkAction(kegiatanJabatanId: string, formData: FormData): Promise<HasilPreview> {
  const sesi = await pastikanAdmin();
  if (!sesi.ok) return sesi;

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "Pilih file Excel (.xlsx) terlebih dahulu" };
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const baris = await previewImportSkorApk(kegiatanJabatanId, buffer);
    return { ok: true, baris };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Gagal membaca file Excel" };
  }
}

type HasilImport = { ok: true; hasil: HasilImportSkorApkBanyak } | { ok: false; error: string };

export async function importSkorApkBanyakAction(
  kegiatanId: string,
  kegiatanJabatanId: string,
  baris: unknown[],
): Promise<HasilImport> {
  const sesi = await pastikanAdmin();
  if (!sesi.ok) return sesi;

  try {
    const hasil = await importSkorApkBanyak(kegiatanJabatanId, { baris }, sesi.actorId);
    revalidatePath(`/kegiatan/${kegiatanId}/jabatan/${kegiatanJabatanId}/apk`);
    revalidatePath(`/kegiatan/${kegiatanId}/jabatan/${kegiatanJabatanId}/rekap`);
    return { ok: true, hasil };
  } catch (err) {
    const pesan = err instanceof ZodError ? err.issues[0]?.message : err instanceof Error ? err.message : undefined;
    return { ok: false, error: pesan ?? "Gagal mengimpor skor Asesmen Prediksi Kompetensi" };
  }
}

