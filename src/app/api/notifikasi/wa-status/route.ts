// Controller: GET /api/notifikasi/wa-status — proksi tipis ke notif-service.
// Dipolling dari komponen client di halaman Pengaturan Notifikasi; PASETO
// service token tidak pernah sampai ke browser (tetap di sisi server ini).
import { NextResponse } from "next/server";
import { sesiAktifView } from "@/features/auth/peran-aktif";
import { statusWhatsapp } from "@/features/notifikasi/service";
import { adalahAdmin } from "@/lib/types";

export async function GET() {
  const { role } = await sesiAktifView();
  if (!adalahAdmin(role)) {
    return NextResponse.json({ error: "Tidak berwenang" }, { status: 403 });
  }
  return NextResponse.json(await statusWhatsapp());
}
