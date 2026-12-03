"use server";

import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { formDataKeObjek } from "@/lib/form-data";
import { adalahAdmin, type HasilAksi } from "@/lib/types";
import { sesiAktif } from "@/server/sesi";
import {
  buatKegiatanJabatan,
  editKegiatanJabatan,
  hapusKegiatanJabatan,
  kembalikanStatus,
  majukanStatus,
  simpanKompetensiSimulasi,
  simpanLevelStandarKompetensi,
  simpanMetode,
  simpanMetodeKompetensi,
  simpanBobotDanLevel,
  ValidasiMajukanStatusError,
} from "@/features/kegiatan-jabatan/service";
import type { TujuanPerbaikanStatus } from "@/features/kegiatan-jabatan/queries";
import { statusKegiatanJabatan } from "@/features/kegiatan-jabatan/queries";
// Controller boleh mengorkestrasi beberapa Model lintas-fitur (beda dgn Model
// yang tidak boleh saling impor) — finalisasi hasil adalah keputusan domain
// milik fitur hasil, bukan diduplikasi/dipindah ke fitur kegiatan-jabatan.
import { finalisasiKegiatan } from "@/features/hasil/service";

function pesanError(err: unknown, fallback: string) {
  if (err instanceof ZodError) return err.issues[0]?.message ?? fallback;
  if (err instanceof Error) return err.message;
  return fallback;
}

export async function buatKegiatanJabatanAction(
  kegiatanId: string,
  input: FormData | { namaJabatan: string[] },
): Promise<HasilAksi> {
  const { id: actorId, role } = await sesiAktif();
  if (!adalahAdmin(role) || !actorId) return { ok: false, error: "Hanya admin yang dapat menambah Target Jabatan" };

  try {
    let payload: unknown;
    if (input instanceof FormData) {
      const all = input.getAll("namaJabatan");
      if (all.length > 1) {
        payload = {
          daftarNamaJabatan: all.map((v) => (typeof v === "string" ? v.trim() : "")).filter(Boolean),
        };
      } else {
        payload = formDataKeObjek(input);
      }
    } else {
      payload = {
        daftarNamaJabatan: input.namaJabatan.map((v) => v.trim()).filter(Boolean),
      };
    }
    await buatKegiatanJabatan(kegiatanId, payload, actorId);
  } catch (err) {
    return { ok: false, error: pesanError(err, "Gagal membuat Target Jabatan") };
  }
  revalidatePath(`/kegiatan/${kegiatanId}`);
  return { ok: true };
}

export async function editKegiatanJabatanAction(
  kegiatanId: string,
  kegiatanJabatanId: string,
  formData: FormData,
): Promise<HasilAksi> {
  const { id: actorId, role } = await sesiAktif();
  if (!adalahAdmin(role) || !actorId) return { ok: false, error: "Hanya admin yang dapat mengubah Target Jabatan" };

  try {
    await editKegiatanJabatan(kegiatanJabatanId, formDataKeObjek(formData), actorId);
  } catch (err) {
    return { ok: false, error: pesanError(err, "Gagal menyimpan perubahan Target Jabatan") };
  }
  revalidatePath(`/kegiatan/${kegiatanId}/jabatan/${kegiatanJabatanId}`, "layout");
  revalidatePath("/kegiatan");
  return { ok: true };
}

export async function hapusKegiatanJabatanAction(kegiatanId: string, kegiatanJabatanId: string): Promise<HasilAksi> {
  const { id: actorId, role } = await sesiAktif();
  if (!adalahAdmin(role) || !actorId) return { ok: false, error: "Hanya admin yang dapat menghapus Target Jabatan" };

  try {
    await hapusKegiatanJabatan(kegiatanJabatanId, actorId);
  } catch (err) {
    return { ok: false, error: pesanError(err, "Gagal menghapus Target Jabatan") };
  }
  revalidatePath(`/kegiatan/${kegiatanId}`);
  revalidatePath("/kegiatan");
  return { ok: true };
}

// /kegiatan bisa diakses admin & pimpinan (lihat server/rbac.ts, pimpinan
// perlu lihat rekap), tapi majukan status tetap khusus admin — dicek ulang
// di sini (defense in depth, jangan cuma andalkan RBAC halaman).
export async function majukanStatusAction(
  kegiatanId: string,
  kegiatanJabatanId: string,
): Promise<HasilAksi | { ok: false; error: string; tujuan: TujuanPerbaikanStatus }> {
  const { id: actorId, role } = await sesiAktif();
  if (!adalahAdmin(role) || !actorId) return { ok: false, error: "Hanya admin yang dapat mengubah status" };

  try {
    // Transisi review -> final adalah momen finalisasi: snapshot hasil dulu,
    // gagal (ditolak) bila ada peserta yang penilaiannya belum lengkap.
    const status = await statusKegiatanJabatan(kegiatanJabatanId);
    if (status === "review") {
      await finalisasiKegiatan(kegiatanJabatanId, actorId);
    }
    await majukanStatus(kegiatanJabatanId, actorId);
  } catch (err) {
    if (err instanceof ValidasiMajukanStatusError) {
      return { ok: false, error: err.message, tujuan: err.tujuan };
    }
    return { ok: false, error: err instanceof Error ? err.message : "Gagal memperbarui status" };
  }
  revalidatePath(`/kegiatan/${kegiatanId}/jabatan/${kegiatanJabatanId}`, "layout");
  revalidatePath(`/kegiatan/${kegiatanId}`);
  revalidatePath("/kegiatan");
  revalidatePath("/dashboard");
  revalidatePath("/penilaian");
  return { ok: true };
}

export async function kembalikanStatusAction(
  kegiatanId: string,
  kegiatanJabatanId: string,
  alasan?: string,
): Promise<HasilAksi> {
  const { id: actorId, role } = await sesiAktif();
  if (!adalahAdmin(role) || !actorId) {
    return { ok: false, error: "Hanya admin yang dapat mengembalikan status kegiatan" };
  }

  try {
    await kembalikanStatus(kegiatanJabatanId, actorId, alasan);
  } catch (err) {
    return { ok: false, error: pesanError(err, "Gagal mengembalikan status ke tahap sebelumnya") };
  }
  revalidatePath(`/kegiatan/${kegiatanId}/jabatan/${kegiatanJabatanId}`, "layout");
  revalidatePath(`/kegiatan/${kegiatanId}`);
  revalidatePath("/kegiatan");
  revalidatePath("/dashboard");
  revalidatePath("/penilaian");
  revalidatePath("/tanda-tangan");
  return { ok: true };
}

export async function simpanMetodeAction(
  kegiatanId: string,
  kegiatanJabatanId: string,
  metodeIds: number[],
): Promise<HasilAksi> {
  const { id: actorId, role } = await sesiAktif();
  if (!adalahAdmin(role) || !actorId) return { ok: false, error: "Hanya admin yang dapat mengubah metode" };

  try {
    await simpanMetode(kegiatanJabatanId, { metodeIds }, actorId);
  } catch (err) {
    return { ok: false, error: pesanError(err, "Gagal menyimpan metode") };
  }
  revalidatePath(`/kegiatan/${kegiatanId}/jabatan/${kegiatanJabatanId}`);
  return { ok: true };
}

export async function simpanKompetensiSimulasiAction(
  kegiatanId: string,
  kegiatanJabatanId: string,
  kompetensiIds: number[],
): Promise<HasilAksi> {
  const { id: actorId, role } = await sesiAktif();
  if (!adalahAdmin(role) || !actorId) {
    return { ok: false, error: "Hanya admin yang dapat mengubah kompetensi simulasi" };
  }

  try {
    await simpanKompetensiSimulasi(kegiatanJabatanId, { kompetensiIds }, actorId);
  } catch (err) {
    return { ok: false, error: pesanError(err, "Gagal menyimpan kompetensi simulasi") };
  }
  revalidatePath(`/kegiatan/${kegiatanId}/jabatan/${kegiatanJabatanId}`);
  return { ok: true };
}

export async function simpanLevelStandarKompetensiAction(
  kegiatanId: string,
  kegiatanJabatanId: string,
  sel: { kompetensiId: number; levelStandar: number }[],
): Promise<HasilAksi> {
  const { id: actorId, role } = await sesiAktif();
  if (!adalahAdmin(role) || !actorId) {
    return { ok: false, error: "Hanya admin yang dapat mengubah Level Standar" };
  }

  try {
    await simpanLevelStandarKompetensi(kegiatanJabatanId, { sel }, actorId);
  } catch (err) {
    return { ok: false, error: pesanError(err, "Gagal menyimpan Level Standar") };
  }
  revalidatePath(`/kegiatan/${kegiatanId}/jabatan/${kegiatanJabatanId}`);
  return { ok: true };
}

export async function simpanMetodeKompetensiAction(
  kegiatanId: string,
  kegiatanJabatanId: string,
  sel: { metodeId: number; kompetensiId: number; bobot: number }[],
): Promise<HasilAksi> {
  const { id: actorId, role } = await sesiAktif();
  if (!adalahAdmin(role) || !actorId) {
    return { ok: false, error: "Hanya admin yang dapat mengubah Bobot Penilaian" };
  }

  try {
    await simpanMetodeKompetensi(kegiatanJabatanId, { sel }, actorId);
  } catch (err) {
    return { ok: false, error: pesanError(err, "Gagal menyimpan Bobot Penilaian") };
  }
  revalidatePath(`/kegiatan/${kegiatanId}/jabatan/${kegiatanJabatanId}`);
  return { ok: true };
}

export async function simpanBobotDanLevelAction(
  kegiatanId: string,
  kegiatanJabatanId: string,
  dataBobot: { metodeId: number; kompetensiId: number; bobot: number }[],
  dataLevel: { kompetensiId: number; levelStandar: number }[],
): Promise<HasilAksi> {
  const { id: actorId, role } = await sesiAktif();
  if (!adalahAdmin(role) || !actorId) {
    return { ok: false, error: "Hanya admin yang dapat mengubah Bobot Penilaian" };
  }

  try {
    await simpanBobotDanLevel(kegiatanJabatanId, { sel: dataBobot }, { sel: dataLevel }, actorId);
  } catch (err) {
    return { ok: false, error: pesanError(err, "Gagal menyimpan Bobot Penilaian") };
  }
  revalidatePath(`/kegiatan/${kegiatanId}/jabatan/${kegiatanJabatanId}`);
  return { ok: true };
}
