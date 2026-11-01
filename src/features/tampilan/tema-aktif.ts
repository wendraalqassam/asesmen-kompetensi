import { cache } from "react";
import { cookies } from "next/headers";
import {
  COOKIE_MODE,
  TEMA_DEFAULT,
  temaValid,
  type PaletKustom,
  type PengaturanTemaValue,
} from "@/features/tampilan/katalog";
import { db } from "@/server/db";

export interface DataTampilanSistem {
  tema: string;
  custom?: PaletKustom;
  semuaKustom: Record<string, PaletKustom>;
}

/**
 * Baca tema antarmuka instansi dari database (app_settings key 'ui_theme').
 * Menggunakan React cache agar tidak query berulang dalam satu siklus render.
 */
export const bacaTemaSistem = cache(async (): Promise<DataTampilanSistem> => {
  try {
    const row = await db.appSetting.findUnique({ where: { key: "ui_theme" } });
    const val = row?.value as PengaturanTemaValue | undefined;
    const temaId = val?.theme && temaValid(val.theme) ? val.theme : TEMA_DEFAULT;
    const semuaKustom = val?.custom ?? {};
    return {
      tema: temaId,
      custom: semuaKustom[temaId],
      semuaKustom,
    };
  } catch {
    // fallback jika database offline saat bootstrap
  }
  return {
    tema: TEMA_DEFAULT,
    semuaKustom: {},
  };
});

/** Dibaca root layout agar data-theme & mode ter-render server-side (tanpa flash). */
export async function bacaTampilan(): Promise<{
  tema: string;
  gelap: boolean;
  custom?: PaletKustom;
  semuaKustom: Record<string, PaletKustom>;
}> {
  const jar = await cookies();
  const sistem = await bacaTemaSistem();

  return {
    tema: sistem.tema,
    gelap: jar.get(COOKIE_MODE)?.value === "dark",
    custom: sistem.custom,
    semuaKustom: sistem.semuaKustom,
  };
}
