// Controller: GET /api/kegiatan/[id]/jabatan/[jabatanId]/apk/template — unduh template Excel Input Asesmen Prediksi Kompetensi Target Jabatan ini.
import { NextResponse, type NextRequest } from "next/server";
import { sesiAktifView } from "@/features/auth/peran-aktif";
import { templateImportSkorApkBuffer } from "@/features/apk/service";
import { adalahAdmin } from "@/lib/types";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string; jabatanId: string }> }) {
  const { role } = await sesiAktifView();
  if (!adalahAdmin(role)) {
    return NextResponse.json({ error: "Tidak berwenang mengunduh template" }, { status: 403 });
  }

  const { jabatanId } = await params;
  const buffer = await templateImportSkorApkBuffer(jabatanId);

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="template-input-apk.xlsx"',
    },
  });
}

