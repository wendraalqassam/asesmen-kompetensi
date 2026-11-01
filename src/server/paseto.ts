// Token PASETO — pengganti JWT (lihat KONSEP-APLIKASI.md bab 2).
// v3.local (terenkripsi, symmetric) utk access token user;
// v4.public (ditandatangani) utk service token antar-layanan.
// (library `paseto` mengimplementasikan local di V3 dan public di V4)
import { V3, V4 } from "paseto";
import { createSecretKey } from "node:crypto";
import type { Role } from "@/lib/types";

/** Nama cookie access token — satu sumber utk proxy, controller, dan service. */
export const ACCESS_TOKEN_COOKIE = "jpt_access";

/** Nama cookie sesi refresh (id sesi di Redis, lihat server/sesi-refresh.ts). */
export const REFRESH_SESSION_COOKIE = "jpt_session";

const localKey = () => {
  const hex = process.env.PASETO_LOCAL_KEY;
  if (!hex || hex.length !== 64) {
    throw new Error("PASETO_LOCAL_KEY harus 32 byte hex (64 karakter) — lihat .env.example");
  }
  return createSecretKey(Buffer.from(hex, "hex"));
};

export type AccessTokenPayload = {
  sub: string; // user id
  role: Role;
} & Record<string, unknown>;

export async function issueAccessToken(payload: AccessTokenPayload, expiresIn = "15m") {
  return V3.encrypt(payload, localKey(), { expiresIn, issuer: "jpt-app" });
}

export async function verifyAccessToken(token: string): Promise<AccessTokenPayload> {
  return (await V3.decrypt(token, localKey(), { issuer: "jpt-app" })) as AccessTokenPayload;
}

/**
 * Service token utk memanggil notif-service (audience membatasi penerima).
 * Kunci harus string PASERK "k4.secret.…" (bukan base64 byte acak biasa) —
 * V4.sign menandatangani dengan Ed25519, jadi 64 byte-nya harus pasangan
 * seed+public-key yang valid secara matematis. Generate dengan:
 *   node -e "require('paseto').V4.generateKey('public',{format:'paserk'}).then(k=>console.log(k))"
 */
export async function issueServiceToken(audience: string, expiresIn = "2m") {
  const secret = process.env.PASETO_SERVICE_SECRET_KEY;
  if (!secret) throw new Error("PASETO_SERVICE_SECRET_KEY belum di-set");
  return V4.sign({}, secret, { audience, expiresIn, issuer: "jpt-app" });
}
