"use server";

import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { adalahAdmin, type HasilAksi } from "@/lib/types";
import { sesiAktif } from "@/server/sesi";
import {
  importSkorSjtBanyak,
  previewImportSkorSjt,
  simpanSkorSjt,
  type BarisPreviewImportSjt,
  type HasilImportSkorSjtBanyak,
} from "@/features/sjt/service";

async function pastikanAdmin(): Promise<{ ok: true; actorId: string } | { ok: false; error: string }> {
  const { id, role } = await sesiAktif();
  // Rute /kegiatan/* dapat diakses admin & pimpinan (lihat server/rbac.ts),
  // tapi input SJT khusus admin — dicek ulang di sini (defense in depth).
  if (!adalahAdmin(role) || !id) return { ok: false, error: "Hanya admin yang dapat menginput skor SJT" };
  return { ok: true, actorId: id };
}

export async function simpanSkorSjtAction(
  kegiatanId: string,
  kegiatanJabatanId: string,
  kegiatanPesertaId: string,
  input: { kompetensiId: number; skor: number }[],
): Promise<HasilAksi> {
  const sesi = await pastikanAdmin();
  if (!sesi.ok) return sesi;

  try {
    await simpanSkorSjt(kegiatanPesertaId, input, sesi.actorId);
  } catch (err) {
    const pesan = err instanceof ZodError ? err.issues[0]?.message : err instanceof Error ? err.message : undefined;
    return { ok: false, error: pesan ?? "Gagal menyimpan skor SJT" };
  }
  revalidatePath(`/kegiatan/${kegiatanId}/jabatan/${kegiatanJabatanId}/sjt`);
  revalidatePath(`/kegiatan/${kegiatanId}/jabatan/${kegiatanJabatanId}/rekap`);
  return { ok: true };
}

type HasilPreview = { ok: true; baris: BarisPreviewImportSjt[] } | { ok: false; error: string };

/** Baca & validasi file Excel yang diunggah — belum menyimpan apa pun, cuma pratinjau. */
export async function previewImportSkorSjtAction(kegiatanJabatanId: string, formData: FormData): Promise<HasilPreview> {
  const sesi = await pastikanAdmin();
  if (!sesi.ok) return sesi;

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "Pilih file Excel (.xlsx) terlebih dahulu" };
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const baris = await previewImportSkorSjt(kegiatanJabatanId, buffer);
    return { ok: true, baris };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Gagal membaca file Excel" };
  }
}

type HasilImport = { ok: true; hasil: HasilImportSkorSjtBanyak } | { ok: false; error: string };

export async function importSkorSjtBanyakAction(
  kegiatanId: string,
  kegiatanJabatanId: string,
  baris: unknown[],
): Promise<HasilImport> {
  const sesi = await pastikanAdmin();
  if (!sesi.ok) return sesi;

  try {
    const hasil = await importSkorSjtBanyak(kegiatanJabatanId, { baris }, sesi.actorId);
    revalidatePath(`/kegiatan/${kegiatanId}/jabatan/${kegiatanJabatanId}/sjt`);
    revalidatePath(`/kegiatan/${kegiatanId}/jabatan/${kegiatanJabatanId}/rekap`);
    return { ok: true, hasil };
  } catch (err) {
    const pesan = err instanceof ZodError ? err.issues[0]?.message : err instanceof Error ? err.message : undefined;
    return { ok: false, error: pesan ?? "Gagal mengimpor skor SJT" };
  }
}
