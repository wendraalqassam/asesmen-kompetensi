"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import {
  COOKIE_TEMA,
  temaValid,
  type PaletKustom,
  type PengaturanTemaValue,
} from "@/features/tampilan/katalog";
import { db } from "@/server/db";
import { sesiAktif } from "@/server/sesi";
import { adalahAdmin, type HasilAksi } from "@/lib/types";

/**
 * Terapkan tema untuk seluruh instansi & semua pengguna (disimpan ke database app_settings).
 * Hanya dapat dilakukan oleh admin / super_admin.
 */
export async function terapkanTema(temaId: string): Promise<HasilAksi> {
  const { id, role } = await sesiAktif();
  if (!adalahAdmin(role) || !id) {
    return { ok: false, error: "Hanya admin yang dapat mengubah tema antarmuka" };
  }

  if (!temaValid(temaId)) {
    return { ok: false, error: `Tema tidak dikenal: ${temaId}` };
  }

  // Ambil data pengaturan lama agar custom palette tidak hilang
  const row = await db.appSetting.findUnique({ where: { key: "ui_theme" } });
  const val = (row?.value as PengaturanTemaValue | undefined) ?? { theme: temaId };
  const nextValue: PengaturanTemaValue = {
    ...val,
    theme: temaId,
  };

  // 1. Simpan ke database app_setting agar berlaku untuk seluruh instansi & semua user
  await db.appSetting.upsert({
    where: { key: "ui_theme" },
    update: {
      value: nextValue as unknown as object,
      updatedById: id,
    },
    create: {
      key: "ui_theme",
      value: nextValue as unknown as object,
      updatedById: id,
    },
  });

  // 2. Catat audit log
  await db.auditLog.create({
    data: {
      userId: id,
      aksi: "pengaturan.tema.ubah",
      entitas: "app_setting",
      entitasId: "ui_theme",
      detail: { theme: temaId },
    },
  });

  // 3. Simpan ke cookie sebagai cache lokal SSR
  const jar = await cookies();
  jar.set(COOKIE_TEMA, temaId, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });

  revalidatePath("/", "layout");
  return { ok: true };
}

/**
 * Kustomisasi kombinasi warna tema tertentu (disimpan ke app_settings).
 * Jika palet null, reset ke nilai bawaan tema.
 */
export async function simpanPaletTema(
  temaId: string,
  palet: PaletKustom | null,
  terapkanJuga = false,
): Promise<HasilAksi> {
  const { id, role } = await sesiAktif();
  if (!adalahAdmin(role) || !id) {
    return { ok: false, error: "Hanya admin yang dapat mengubah tema antarmuka" };
  }

  if (!temaValid(temaId)) {
    return { ok: false, error: `Tema tidak dikenal: ${temaId}` };
  }

  if (palet) {
    const hexRegex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
    if (!hexRegex.test(palet.primary) || !hexRegex.test(palet.secondary) || !hexRegex.test(palet.sidebar)) {
      return { ok: false, error: "Format kode warna tidak valid (harus kode hex seperti #0284c7)" };
    }
  }

  const row = await db.appSetting.findUnique({ where: { key: "ui_theme" } });
  const val = (row?.value as PengaturanTemaValue | undefined) ?? { theme: temaId };
  const custom = { ...(val.custom ?? {}) };

  if (palet) {
    custom[temaId] = palet;
  } else {
    delete custom[temaId];
  }

  const nextValue: PengaturanTemaValue = {
    ...val,
    theme: terapkanJuga ? temaId : val.theme,
    custom,
  };

  await db.appSetting.upsert({
    where: { key: "ui_theme" },
    update: {
      value: nextValue as unknown as object,
      updatedById: id,
    },
    create: {
      key: "ui_theme",
      value: nextValue as unknown as object,
      updatedById: id,
    },
  });

  await db.auditLog.create({
    data: {
      userId: id,
      aksi: palet ? "pengaturan.tema.kustomisasi_palet" : "pengaturan.tema.reset_palet",
      entitas: "app_setting",
      entitasId: "ui_theme",
      detail: JSON.parse(JSON.stringify({ temaId, palet, terapkanJuga })),
    },
  });

  if (terapkanJuga) {
    const jar = await cookies();
    jar.set(COOKIE_TEMA, temaId, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
  }

  revalidatePath("/", "layout");
  return { ok: true };
}
