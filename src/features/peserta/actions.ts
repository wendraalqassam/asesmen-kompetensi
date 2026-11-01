"use server";

import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { formDataKeObjek } from "@/lib/form-data";
import { adalahAdmin, type HasilAksi } from "@/lib/types";
import { sesiAktif } from "@/server/sesi";
import {
  hapusPesertaDariJabatan,
  importPesertaBanyak,
  previewImportPeserta,
  tambahPesertaKeKegiatan,
  ubahPeserta,
  type BarisPreviewImport,
  type HasilImportBanyak,
} from "@/features/peserta/service";

async function pastikanAdmin(): Promise<{ ok: true; actorId: string } | { ok: false; error: string }> {
  const { id, role } = await sesiAktif();
  if (!adalahAdmin(role) || !id) return { ok: false, error: "Hanya admin yang dapat mengubah data peserta" };
  return { ok: true, actorId: id };
}

// /kegiatan bisa diakses admin & pimpinan (lihat server/rbac.ts), tapi
// tambah peserta tetap khusus admin — dicek ulang di sini (defense in
// depth, jangan cuma andalkan RBAC halaman).
export async function tambahPesertaAction(
  kegiatanId: string,
  kegiatanJabatanId: string,
  formData: FormData,
): Promise<HasilAksi> {
  const sesi = await pastikanAdmin();
  if (!sesi.ok) return sesi;

  try {
    await tambahPesertaKeKegiatan(kegiatanJabatanId, formDataKeObjek(formData), sesi.actorId);
  } catch (err) {
    const pesan = err instanceof ZodError ? err.issues[0]?.message : err instanceof Error ? err.message : undefined;
    return { ok: false, error: pesan ?? "Gagal menambahkan peserta" };
  }
  revalidatePath(`/kegiatan/${kegiatanId}/jabatan/${kegiatanJabatanId}`);
  return { ok: true };
}

export async function ubahPesertaAction(
  kegiatanId: string,
  kegiatanJabatanId: string,
  pesertaId: string,
  formData: FormData,
): Promise<HasilAksi> {
  const sesi = await pastikanAdmin();
  if (!sesi.ok) return sesi;

  try {
    await ubahPeserta(kegiatanJabatanId, pesertaId, formDataKeObjek(formData), sesi.actorId);
  } catch (err) {
    const pesan = err instanceof ZodError ? err.issues[0]?.message : err instanceof Error ? err.message : undefined;
    return { ok: false, error: pesan ?? "Gagal menyimpan perubahan peserta" };
  }
  revalidatePath(`/kegiatan/${kegiatanId}/jabatan/${kegiatanJabatanId}`);
  return { ok: true };
}

export async function hapusPesertaAction(
  kegiatanId: string,
  kegiatanJabatanId: string,
  kegiatanPesertaId: string,
): Promise<HasilAksi> {
  const sesi = await pastikanAdmin();
  if (!sesi.ok) return sesi;

  try {
    await hapusPesertaDariJabatan(kegiatanPesertaId, sesi.actorId);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Gagal menghapus peserta" };
  }
  revalidatePath(`/kegiatan/${kegiatanId}/jabatan/${kegiatanJabatanId}`);
  return { ok: true };
}

type HasilPreview = { ok: true; baris: BarisPreviewImport[] } | { ok: false; error: string };

/** Baca & validasi file Excel yang diunggah — belum menyimpan apa pun, cuma pratinjau. */
export async function previewImportPesertaAction(kegiatanJabatanId: string, formData: FormData): Promise<HasilPreview> {
  const sesi = await pastikanAdmin();
  if (!sesi.ok) return sesi;

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "Pilih file Excel (.xlsx) terlebih dahulu" };
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const baris = await previewImportPeserta(kegiatanJabatanId, buffer);
    return { ok: true, baris };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Gagal membaca file Excel" };
  }
}

type HasilImport = { ok: true; hasil: HasilImportBanyak } | { ok: false; error: string };

export async function importPesertaBanyakAction(
  kegiatanId: string,
  kegiatanJabatanId: string,
  baris: unknown[],
): Promise<HasilImport> {
  const sesi = await pastikanAdmin();
  if (!sesi.ok) return sesi;

  try {
    const hasil = await importPesertaBanyak(kegiatanJabatanId, { baris }, sesi.actorId);
    revalidatePath(`/kegiatan/${kegiatanId}/jabatan/${kegiatanJabatanId}`);
    return { ok: true, hasil };
  } catch (err) {
    const pesan = err instanceof ZodError ? err.issues[0]?.message : err instanceof Error ? err.message : undefined;
    return { ok: false, error: pesan ?? "Gagal mengimpor peserta" };
  }
}
