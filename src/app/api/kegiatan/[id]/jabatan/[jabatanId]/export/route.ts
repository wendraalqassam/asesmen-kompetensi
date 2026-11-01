// Controller: GET /api/kegiatan/[id]/jabatan/[jabatanId]/export — unduh rekap hasil Target Jabatan sbg Excel.
import { NextResponse, type NextRequest } from "next/server";
import { sesiAktifView } from "@/features/auth/peran-aktif";
import { generateRekapExcel } from "@/features/export/service";
import { adalahAdmin } from "@/lib/types";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string; jabatanId: string }> }) {
  const { role, id: actorId } = await sesiAktifView();
  if (!adalahAdmin(role) && role !== "pimpinan") {
    return NextResponse.json({ error: "Tidak berwenang mengunduh rekap" }, { status: 403 });
  }

  const { jabatanId } = await params;
  const { buffer, namaFile } = await generateRekapExcel(jabatanId, actorId);

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${namaFile}"`,
    },
  });
}
