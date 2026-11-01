"use server";

import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { formDataKeObjek } from "@/lib/form-data";
import { adalahAdmin, type HasilAksi } from "@/lib/types";
import { sesiAktif } from "@/server/sesi";
import { buatKegiatan, hapusKegiatan } from "@/features/kegiatan/service";

// /kegiatan bisa diakses admin & pimpinan (lihat server/rbac.ts, pimpinan
// perlu lihat rekap), tapi buat kegiatan baru tetap khusus admin — dicek
// ulang di sini (defense in depth, jangan cuma andalkan RBAC halaman).
export async function buatKegiatanAction(formData: FormData): Promise<HasilAksi> {
  const { id: actorId, role } = await sesiAktif();
  if (!adalahAdmin(role) || !actorId) return { ok: false, error: "Hanya admin yang dapat membuat kegiatan" };

  try {
    await buatKegiatan(formDataKeObjek(formData), actorId);
  } catch (err) {
    const pesan = err instanceof ZodError ? err.issues[0]?.message : undefined;
    return { ok: false, error: pesan ?? "Gagal membuat kegiatan" };
  }
  revalidatePath("/kegiatan");
  return { ok: true };
}

export async function hapusKegiatanAction(kegiatanId: string): Promise<HasilAksi> {
  const { id: actorId, role } = await sesiAktif();
  if (!adalahAdmin(role) || !actorId) return { ok: false, error: "Hanya admin yang dapat menghapus kegiatan" };

  try {
    await hapusKegiatan(kegiatanId, actorId);
  } catch (err) {
    const pesan = err instanceof ZodError ? err.issues[0]?.message : err instanceof Error ? err.message : undefined;
    return { ok: false, error: pesan ?? "Gagal menghapus kegiatan" };
  }
  revalidatePath("/kegiatan");
  return { ok: true };
}
