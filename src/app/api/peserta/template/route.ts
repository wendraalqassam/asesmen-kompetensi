// Controller: GET /api/peserta/template — unduh template Excel kosong utk import peserta massal.
import { NextResponse } from "next/server";
import { sesiAktifView } from "@/features/auth/peran-aktif";
import { templateImportPesertaBuffer } from "@/features/peserta/service";
import { adalahAdmin } from "@/lib/types";

export async function GET() {
  const { role } = await sesiAktifView();
  if (!adalahAdmin(role)) {
    return NextResponse.json({ error: "Tidak berwenang mengunduh template" }, { status: 403 });
  }

  const buffer = await templateImportPesertaBuffer();

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="template-import-peserta.xlsx"',
    },
  });
}
