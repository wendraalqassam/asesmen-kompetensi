import argon2 from "argon2";
import { randomBytes } from "node:crypto";
import { db } from "@/server/db";
import { issueAccessToken } from "@/server/paseto";
import { buatSesiRefresh, hapusSesiRefresh, userIdSesiRefresh } from "@/server/sesi-refresh";
import { LoginSchema } from "@/features/auth/schema";
import type { Role } from "@/lib/types";

// Controller (route handler) butuh nama cookie tapi dilarang menyentuh
// lapis server langsung — diekspor ulang dari sini.
export { ACCESS_TOKEN_COOKIE, REFRESH_SESSION_COOKIE } from "@/server/paseto";

/**
 * Access token PASETO (stateless, tidak bisa dicabut sebelum kedaluwarsa)
 * sengaja berumur PENDEK. Sesi "login" sesungguhnya (SESI_REFRESH_DETIK)
 * hidup di Redis (server/sesi-refresh.ts) — proxy.ts menerbitkan access
 * token baru selama sesi refresh masih sah, jadi user tidak perlu login
 * ulang tiap 15 menit walau access token-nya pendek.
 */
export const AKSES_TOKEN_DETIK = 15 * 60;
export const SESI_REFRESH_DETIK = 8 * 60 * 60;

// Dihitung sekali saat modul dimuat (bukan per-request) — target verify
// PALSU dipakai ketika akun tidak ditemukan/nonaktif, supaya argon2.verify
// SELALU dijalankan apa pun hasilnya. Tanpa ini, "akun tidak ada" (skip
// verify, cepat) vs "password salah" (jalankan verify, lambat krn argon2
// sengaja computationally expensive) punya waktu respons berbeda — celah
// user-enumeration lewat timing side-channel.
const hashPalsuPromise = argon2.hash(randomBytes(32).toString("hex"), { type: argon2.argon2id });

/**
 * Verifikasi kredensial → access token pendek + id sesi refresh, atau null
 * bila tidak sah. Alasan gagal sengaja tidak dibedakan (username vs password)
 * agar tidak membocorkan akun mana yang terdaftar — termasuk lewat waktu
 * respons (lihat hashPalsuPromise).
 */
export async function login(
  input: unknown,
): Promise<{ token: string; refreshSessionId: string; role: Role } | null> {
  const { username, password } = LoginSchema.parse(input);
  const u = username.trim();

  const user = await db.user.findFirst({
    where: {
      OR: [
        { username: { equals: u, mode: "insensitive" } },
        { email: { equals: u, mode: "insensitive" } },
      ],
    },
  });
  const hashUntukVerifikasi = user?.isActive ? user.passwordHash : await hashPalsuPromise;
  const passwordValid = await argon2.verify(hashUntukVerifikasi, password);

  if (!user || !user.isActive || !passwordValid) return null;

  const token = await issueAccessToken({ sub: user.id, role: user.role }, `${AKSES_TOKEN_DETIK}s`);
  const refreshSessionId = await buatSesiRefresh(user.id, SESI_REFRESH_DETIK);
  return { token, refreshSessionId, role: user.role };
}

/**
 * Dipanggil proxy.ts saat access token sudah kedaluwarsa tapi cookie sesi
 * refresh masih ada — terbitkan access token baru TANPA user login ulang,
 * selama sesi refresh-nya masih sah di Redis. Role & status aktif dibaca
 * ULANG dari DB (bukan dari token lama) — efek sampingnya: perubahan role
 * atau nonaktifkan akun oleh admin ikut berlaku maks. dalam AKSES_TOKEN_DETIK
 * (~15 menit), tidak perlu menunggu SESI_REFRESH_DETIK (8 jam) penuh.
 */
export async function refreshAksesToken(
  refreshSessionId: string,
): Promise<{ token: string; role: Role; userId: string } | null> {
  const userId = await userIdSesiRefresh(refreshSessionId);
  if (!userId) return null;

  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user || !user.isActive) return null;

  const token = await issueAccessToken({ sub: user.id, role: user.role }, `${AKSES_TOKEN_DETIK}s`);
  return { token, role: user.role, userId: user.id };
}

/** Cabut sesi refresh (logout) — access token lama tetap jalan sampai kedaluwarsa alami (maks ~15 menit). */
export async function logoutSesi(refreshSessionId: string | undefined): Promise<void> {
  if (refreshSessionId) await hapusSesiRefresh(refreshSessionId);
}

/**
 * Re-autentikasi: cocokkan password terhadap user yang SEDANG login (bukan
 * pencarian by-email). Dipakai aksi sensitif (mis. tanda tangan dokumen)
 * agar tidak bisa terjadi dari sesi yang ditinggal terbuka.
 */
export async function verifikasiPasswordUlang(userId: string, password: string): Promise<boolean> {
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user || !user.isActive) return false;
  return argon2.verify(user.passwordHash, password);
}
