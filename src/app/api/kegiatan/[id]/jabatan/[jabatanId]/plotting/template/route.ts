// Controller: GET /api/kegiatan/[id]/jabatan/[jabatanId]/plotting/template — unduh template Excel Plotting Asesor Target Jabatan ini.
import { NextResponse, type NextRequest } from "next/server";
import { sesiAktifView } from "@/features/auth/peran-aktif";
import { templatePlottingAsesorBuffer } from "@/features/penugasan/service";
import { adalahAdmin } from "@/lib/types";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string; jabatanId: string }> }) {
  const { role } = await sesiAktifView();
  if (!adalahAdmin(role)) {
    return NextResponse.json({ error: "Tidak berwenang mengunduh template" }, { status: 403 });
  }

  const { jabatanId } = await params;
  const buffer = await templatePlottingAsesorBuffer(jabatanId);

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="template-plotting-asesor.xlsx"',
    },
  });
}

