import { sesiAktif, type SesiAktif } from "@/server/sesi";
import type { Role } from "@/lib/types";

/**
 * Role pengguna saat ini — dipakai lapis View (layout, navigasi).
 * Controller yang juga butuh user id (mis. audit log) pakai sesiAktif()
 * dari @/server/sesi langsung; ini cuma pembungkus tipis untuk app/,
 * yang dilarang mengimpor @/server/* secara langsung (lihat eslint.config.mjs).
 */
export async function peranAktif(): Promise<Role> {
  return (await sesiAktif()).role;
}

/** Sesi penuh (id+role) untuk View yang butuh keduanya, mis. guard kepemilikan tugas. */
export async function sesiAktifView(): Promise<SesiAktif> {
  return sesiAktif();
}
