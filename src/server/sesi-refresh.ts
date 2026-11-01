// Refresh session di Redis — pasangan dari access token PASETO berumur
// pendek (lihat server/paseto.ts). Access token TIDAK bisa dicabut sebelum
// kedaluwarsa (stateless), jadi umurnya sengaja pendek (~15 menit); sesi
// "login" yang sesungguhnya (8 jam) hidup di sini, di Redis, sehingga BISA
// dicabut kapan saja (logout, admin nonaktifkan akun) — proxy.ts memakai
// modul ini untuk menerbitkan access token baru selama sesi refresh masih
// sah, tanpa user perlu login ulang tiap 15 menit.
import { randomBytes } from "node:crypto";
import { redis } from "@/server/redis";

const PREFIX = "sesi_refresh:";

// ioredis defaults ke offline queue: kalau Redis tidak terjangkau, command
// MENGGANTUNG (nunggu reconnect) bukan langsung gagal. Ini dipanggil dari
// proxy.ts (gerbang tiap halaman terproteksi) — batasi waktu tunggu supaya
// Redis mati bikin "wajib login ulang" (gagal-aman), bukan semua halaman
// hang tanpa batas.
const TIMEOUT_MS = 2000;
function denganTimeout<T>(promise: Promise<T>): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error("Redis timeout")), TIMEOUT_MS)),
  ]);
}

/** Buat sesi refresh baru, kembalikan session id (dipakai sbg nilai cookie). */
export async function buatSesiRefresh(userId: string, umurDetik: number): Promise<string> {
  const sessionId = randomBytes(32).toString("hex");
  await denganTimeout(redis.set(`${PREFIX}${sessionId}`, userId, "EX", umurDetik));
  return sessionId;
}

/** userId pemilik sesi, atau null kalau sesi tidak ada/sudah kedaluwarsa/dicabut. */
export async function userIdSesiRefresh(sessionId: string): Promise<string | null> {
  if (!sessionId) return null;
  return denganTimeout(redis.get(`${PREFIX}${sessionId}`));
}

/** Cabut satu sesi refresh (logout). Idempotent — aman dipanggil pada id yg sudah tidak ada. */
export async function hapusSesiRefresh(sessionId: string): Promise<void> {
  if (!sessionId) return;
  await redis.del(`${PREFIX}${sessionId}`);
}
