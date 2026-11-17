// Controller: POST /api/auth/login — validasi → service → set cookie sesi.
import { NextResponse, type NextRequest } from "next/server";
import { ZodError } from "zod";
import {
  ACCESS_TOKEN_COOKIE,
  AKSES_TOKEN_DETIK,
  REFRESH_SESSION_COOKIE,
  SESI_REFRESH_DETIK,
  login,
} from "@/features/auth/service";

export async function POST(req: NextRequest) {
  let hasil;
  try {
    hasil = await login(await req.json());
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json({ error: err.issues[0]?.message ?? "Input tidak valid" }, { status: 400 });
    }
    throw err;
  }

  if (!hasil) {
    return NextResponse.json({ error: "Username atau password salah" }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true, role: hasil.role });
  const isHttps = req.nextUrl.protocol === "https:" || req.headers.get("x-forwarded-proto") === "https";
  const cookieDasar = {
    httpOnly: true,
    secure: isHttps,
    sameSite: "lax" as const,
    path: "/",
  };
  // Access token pendek (dibaca proxy.ts tiap request) + sesi refresh di
  // Redis (umur sebenarnya "tetap login" — lihat features/auth/service.ts).
  res.cookies.set(ACCESS_TOKEN_COOKIE, hasil.token, { ...cookieDasar, maxAge: AKSES_TOKEN_DETIK });
  res.cookies.set(REFRESH_SESSION_COOKIE, hasil.refreshSessionId, { ...cookieDasar, maxAge: SESI_REFRESH_DETIK });
  return res;
}
