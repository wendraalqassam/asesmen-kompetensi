// Controller: POST /api/auth/logout — cabut sesi refresh di Redis + hapus cookie.
import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_TOKEN_COOKIE, REFRESH_SESSION_COOKIE, logoutSesi } from "@/features/auth/service";

export async function POST(req: NextRequest) {
  await logoutSesi(req.cookies.get(REFRESH_SESSION_COOKIE)?.value);

  const res = NextResponse.json({ ok: true });
  res.cookies.delete(ACCESS_TOKEN_COOKIE);
  res.cookies.delete(REFRESH_SESSION_COOKIE);
  return res;
}
