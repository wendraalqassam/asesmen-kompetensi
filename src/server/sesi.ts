import { cookies, headers } from "next/headers";
import { db } from "@/server/db";
import { ACCESS_TOKEN_COOKIE, REFRESH_SESSION_COOKIE, verifyAccessToken } from "@/server/paseto";
import { userIdSesiRefresh } from "@/server/sesi-refresh";
import type { Role } from "@/lib/types";

const ROLE_VALID: Role[] = ["super_admin", "admin", "asesor", "pimpinan"];

export interface SesiAktif {
  id: string | null;
  role: Role;
}

/**
 * Identitas & role pengguna saat ini.
 * 1. Dibaca pertama kali dari header x-user-id & x-user-role (diset proxy).
 * 2. Jika header kosong/hilang (mis. hard refresh Ctrl+Shift+R atau SSR request),
 *    fallback membaca langsung cookie sesi (PASETO / Redis refresh token).
 * 3. Jika userId ditemukan, role diverifikasi langsung ke database untuk menjamin
 *    konsistensi RBAC di setiap request.
 */
export async function sesiAktif(): Promise<SesiAktif> {
  let userId: string | null = null;
  let role: Role = "asesor";

  // 1. Coba baca dari header request (yang diteruskan oleh proxy)
  try {
    const daftarHeader = await headers();
    userId = daftarHeader.get("x-user-id");
    const headerRole = daftarHeader.get("x-user-role");
    if (headerRole && (ROLE_VALID as string[]).includes(headerRole)) {
      role = headerRole as Role;
    }
  } catch {
    // abaikan jika headers() tidak tersedia
  }

  // 2. Jika userId tidak ditemukan di header (misal pada hard refresh), baca dari cookie
  if (!userId) {
    try {
      const cookieJar = await cookies();
      const token = cookieJar.get(ACCESS_TOKEN_COOKIE)?.value;
      if (token) {
        try {
          const identitas = await verifyAccessToken(token);
          if (identitas?.sub) {
            userId = identitas.sub;
            if (identitas.role && (ROLE_VALID as string[]).includes(identitas.role)) {
              role = identitas.role;
            }
          }
        } catch {
          // token access expired / invalid
        }
      }

      // Jika access token belum menghasilkan userId, periksa refresh session
      if (!userId) {
        const refreshId = cookieJar.get(REFRESH_SESSION_COOKIE)?.value;
        if (refreshId) {
          try {
            const uid = await userIdSesiRefresh(refreshId);
            if (uid) userId = uid;
          } catch {
            // Redis error / timeout
          }
        }
      }
    } catch {
      // abaikan jika cookies() tidak tersedia
    }
  }

  // 3. Verifikasi role pengguna langsung ke database jika userId ada
  if (userId) {
    try {
      const user = await db.user.findUnique({
        where: { id: userId },
        select: { role: true, isActive: true },
      });
      if (user && user.isActive && user.role) {
        role = user.role as Role;
      } else {
        userId = null;
      }
    } catch {
      // fallback gunakan role dari token
    }
  }

  return {
    id: userId,
    role,
  };
}
