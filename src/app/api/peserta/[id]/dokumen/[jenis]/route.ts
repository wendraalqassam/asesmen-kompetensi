// Controller: GET /api/peserta/[id]/dokumen/[jenis] — lihat dokumen DRH atau SACI peserta di tab baru (inline PDF view).
import { NextResponse, type NextRequest } from "next/server";
import { sesiAktifView } from "@/features/auth/peran-aktif";
import { ambilDokumenPeserta, type JenisDokumenPeserta } from "@/features/peserta/service";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; jenis: string }> },
) {
  const { id: userId } = await sesiAktifView();
  if (!userId) {
    return NextResponse.json({ error: "Tidak berwenang mengakses dokumen ini" }, { status: 401 });
  }

  const { id, jenis } = await params;
  const jenisRendah = jenis.toLowerCase();
  if (jenisRendah !== "drh" && jenisRendah !== "saci") {
    return NextResponse.json({ error: "Jenis dokumen tidak valid (harus drh atau saci)" }, { status: 400 });
  }

  const kegiatanJabatanId = req.nextUrl.searchParams.get("kegiatanJabatanId");

  try {
    const { buffer, mime, namaFile } = await ambilDokumenPeserta(
      id,
      jenisRendah as JenisDokumenPeserta,
      kegiatanJabatanId,
    );
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": mime,
        "Content-Disposition": `inline; filename="${namaFile.replace(/"/g, "")}"`,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Dokumen tidak ditemukan" },
      { status: 404 },
    );
  }
}
