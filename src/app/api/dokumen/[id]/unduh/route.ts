// Controller: GET /api/dokumen/[id]/unduh?ditandatangani=1 — lihat/unduh dokumen resmi.
//
// Dialirkan lewat server aplikasi sendiri (bukan presigned URL langsung ke
// MinIO) — lihat komentar unduhDokumen (features/dokumen/service.ts) utk
// alasannya. Akses dilindungi sesi login (sama seperti halaman
// /tanda-tangan), bukan lewat signature URL yang bisa dipakai siapa pun yang
// punya link-nya.
import { NextResponse, type NextRequest } from "next/server";
import { sesiAktifView } from "@/features/auth/peran-aktif";
import { unduhDokumen } from "@/features/dokumen/service";
import { adalahAdmin } from "@/lib/types";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { role } = await sesiAktifView();
  if (!adalahAdmin(role) && role !== "pimpinan") {
    return NextResponse.json({ error: "Tidak berwenang mengakses dokumen ini" }, { status: 403 });
  }

  const { id } = await params;
  const tertandatangani = req.nextUrl.searchParams.get("ditandatangani") === "1";

  try {
    const { buffer, mime, namaFile } = await unduhDokumen(id, tertandatangani);
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": mime,
        "Content-Disposition": `inline; filename="${namaFile}"`,
      },
    });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Dokumen tidak ditemukan" }, { status: 404 });
  }
}
