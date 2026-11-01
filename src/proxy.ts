// Middleware Next.js 16 (proxy) — gerbang auth + RBAC untuk semua rute terproteksi.
// Verifikasi PASETO v3.local dari httpOnly cookie; kalau access token
// kedaluwarsa tapi sesi refresh (Redis) masih sah, terbitkan access token
// baru transparan (lihat features/auth/service.ts) — user tidak perlu login
// ulang tiap ~15 menit. Detail izin per-aksi tetap divalidasi ulang di
// server actions / route handlers (defense in depth).
import { NextResponse, type NextRequest } from "next/server";
import {
  ACCESS_TOKEN_COOKIE,
  AKSES_TOKEN_DETIK,
  REFRESH_SESSION_COOKIE,
  refreshAksesToken,
} from "@/features/auth/service";
import { verifyAccessToken } from "@/server/paseto";
import { aturanUntukPath, bolehAkses } from "@/server/rbac";
import type { Role } from "@/lib/types";

type Identitas = { sub: string; role: Role };

export default async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (!aturanUntukPath(pathname)) return NextResponse.next();

  const isApi = pathname.startsWith("/api");
  const token = req.cookies.get(ACCESS_TOKEN_COOKIE)?.value;

  let identitas: Identitas | null = null;
  if (token) {
    try {
      identitas = await verifyAccessToken(token);
    } catch {
      identitas = null; // kedaluwarsa/tidak valid — coba refresh di bawah
    }
  }

  // Access token kosong/kedaluwarsa — coba perpanjang lewat sesi refresh di
  // Redis TANPA user login ulang, selama sesi itu belum dicabut/kedaluwarsa.
  // try/catch: kalau Redis tidak terjangkau, gagal-aman ke "tidak terautentikasi"
  // (redirect ke login) — bukan 500 di semua halaman terproteksi.
  let tokenBaru: string | null = null;
  if (!identitas) {
    const refreshId = req.cookies.get(REFRESH_SESSION_COOKIE)?.value;
    if (refreshId) {
      try {
        const hasil = await refreshAksesToken(refreshId);
        if (hasil) {
          identitas = { sub: hasil.userId, role: hasil.role };
          tokenBaru = hasil.token;
        }
      } catch {
        identitas = null;
      }
    }
  }

  if (!identitas) return tolak(req, isApi);

  if (!bolehAkses(identitas.role, pathname)) {
    return isApi
      ? NextResponse.json({ error: "akses ditolak" }, { status: 403 })
      : NextResponse.redirect(new URL("/dashboard", req.url));
  }

  // Teruskan identitas ke server components / handlers tanpa decode ulang
  const headers = new Headers(req.headers);
  headers.set("x-user-id", identitas.sub);
  headers.set("x-user-role", identitas.role);
  const res = NextResponse.next({ request: { headers } });

  if (tokenBaru) {
    res.cookies.set(ACCESS_TOKEN_COOKIE, tokenBaru, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: AKSES_TOKEN_DETIK,
    });
  }

  return res;
}

function tolak(req: NextRequest, isApi: boolean) {
  if (isApi) return NextResponse.json({ error: "tidak terautentikasi" }, { status: 401 });
  const login = new URL("/login", req.url);
  login.searchParams.set("dari", req.nextUrl.pathname);
  const res = NextResponse.redirect(login);
  res.cookies.delete(ACCESS_TOKEN_COOKIE);
  res.cookies.delete(REFRESH_SESSION_COOKIE);
  return res;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/kamus-kompetensi/:path*",
    "/panduan/:path*",
    "/kegiatan/:path*",
    "/penilaian/:path*",
    "/tanda-tangan/:path*",
    "/master/:path*",
    "/pengguna/:path*",
    "/pengaturan/:path*",
    "/audit/:path*",
    "/api/:path*",
  ],
};
