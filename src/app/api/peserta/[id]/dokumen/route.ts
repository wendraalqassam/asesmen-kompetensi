import { NextResponse, type NextRequest } from "next/server";
import { sesiAktif } from "@/server/sesi";
import { adalahAdmin } from "@/lib/types";
import { uploadDokumenPeserta } from "@/features/peserta/service";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: actorId, role } = await sesiAktif();
  if (!adalahAdmin(role) || !actorId) {
    return NextResponse.json({ ok: false, error: "Hanya admin yang dapat mengunggah dokumen peserta" }, { status: 403 });
  }

  const { id: pesertaId } = await params;
  const kegiatanJabatanId = req.nextUrl.searchParams.get("kegiatanJabatanId");
  if (!kegiatanJabatanId) {
    return NextResponse.json({ ok: false, error: "Parameter kegiatanJabatanId wajib diisi" }, { status: 400 });
  }

  try {
    const formData = await req.formData();
    const fileDrh = formData.get("fileDrh");
    const fileSaci = formData.get("fileSaci");

    let drhBuffer: Buffer | undefined;
    let saciBuffer: Buffer | undefined;

    if (fileDrh instanceof File && fileDrh.size > 0) {
      if (!fileDrh.name.toLowerCase().endsWith(".pdf") && fileDrh.type !== "application/pdf") {
        return NextResponse.json({ ok: false, error: "Dokumen DRH wajib berformat PDF (.pdf)" }, { status: 400 });
      }
      drhBuffer = Buffer.from(await fileDrh.arrayBuffer());
    }

    if (fileSaci instanceof File && fileSaci.size > 0) {
      if (!fileSaci.name.toLowerCase().endsWith(".pdf") && fileSaci.type !== "application/pdf") {
        return NextResponse.json({ ok: false, error: "Dokumen SACI wajib berformat PDF (.pdf)" }, { status: 400 });
      }
      saciBuffer = Buffer.from(await fileSaci.arrayBuffer());
    }

    if (!drhBuffer && !saciBuffer) {
      return NextResponse.json({ ok: false, error: "Pilih minimal satu file dokumen PDF (DRH atau SACI)" }, { status: 400 });
    }

    await uploadDokumenPeserta(kegiatanJabatanId, pesertaId, { drhBuffer, saciBuffer }, actorId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Gagal mengunggah dokumen peserta" },
      { status: 500 },
    );
  }
}
