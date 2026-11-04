import { db } from "@/server/db";
import { SimpanPenilaianSchema } from "@/features/penilaian/schema";

/**
 * Simpan (atau perbarui) penilaian satu kompetensi. Skor diambil langsung
 * dari opsi Skala Nilai yang dipilih asesor (bukan dihitung dari checklist
 * lagi) — lihat KONSEP-APLIKASI.md bab 8.3. Opsi harus milik skala yang
 * dipetakan ke kompetensi ini pada Target Jabatan yang sama (lihat
 * kegiatan_kompetensi_skala_nilai). Menolak bila penugasan bukan milik
 * actor, Target Jabatan belum berstatus "berlangsung" (asesmen belum
 * dibuka — mis. masih persiapan/plotting), nilai yang dipilih tidak valid
 * untuk kompetensi/Target Jabatan ini, atau sudah disubmit.
 */
export async function simpanPenilaian(input: unknown, actorId: string, actorRole?: string) {
  const data = SimpanPenilaianSchema.parse(input);
  const isSuperOrAdmin = actorRole === "admin" || actorRole === "super_admin";

  const penugasan = await db.penugasanAsesor.findUniqueOrThrow({
    where: { id: data.penugasanId },
    include: { kegiatanPeserta: { include: { kegiatanJabatan: true } } },
  });
  if (!isSuperOrAdmin && penugasan.asesorId !== actorId) {
    throw new Error("Anda tidak ditugaskan untuk menilai peserta ini");
  }
  const statusJabatan = penugasan.kegiatanPeserta.kegiatanJabatan.status;
  const bolehEdit = statusJabatan === "berlangsung" || (isSuperOrAdmin && statusJabatan === "review");
  if (!bolehEdit) {
    throw new Error(
      statusJabatan === "final"
        ? "Target Jabatan ini sudah final — penilaian tidak lagi dapat diubah"
        : statusJabatan === "review"
          ? "Target Jabatan ini sedang dalam tahap Review — penilaian asesor telah ditutup dan tidak dapat diubah lagi"
          : "Penilaian belum bisa diisi — Target Jabatan belum berstatus \"Berlangsung\""
    );
  }

  const opsi = await db.kegiatanSkalaNilaiOpsi.findUnique({ where: { id: data.skalaNilaiOpsiId } });
  const pemetaan = await db.kegiatanKompetensiSkalaNilai.findUnique({
    where: {
      kegiatanJabatanId_kompetensiId: {
        kegiatanJabatanId: penugasan.kegiatanPeserta.kegiatanJabatanId,
        kompetensiId: data.kompetensiId,
      },
    },
  });
  if (!opsi || !pemetaan || pemetaan.skalaNilaiId !== opsi.skalaNilaiId) {
    throw new Error("Nilai yang dipilih tidak valid untuk kompetensi/Target Jabatan ini");
  }

  const kunci = {
    kegiatanPesertaId: penugasan.kegiatanPesertaId,
    metodeId: penugasan.metodeId,
    kompetensiId: data.kompetensiId,
  };

  return db.penilaian.upsert({
    where: { kegiatanPesertaId_metodeId_kompetensiId: kunci },
    update: {
      evidence: data.evidence,
      indikator: data.indikator,
      skalaNilaiOpsiId: opsi.id,
      skor: opsi.skor,
      dinilaiOlehId: penugasan.asesorId,
      status: "draft",
    },
    create: {
      ...kunci,
      dinilaiOlehId: penugasan.asesorId,
      evidence: data.evidence,
      indikator: data.indikator,
      skalaNilaiOpsiId: opsi.id,
      skor: opsi.skor,
      status: "draft",
    },
  });
}

/** Submit seluruh penilaian satu tugas (peserta+metode) sekaligus — mengunci. */
export async function submitPenilaian(penugasanId: string, actorId: string, actorRole?: string) {
  const isSuperOrAdmin = actorRole === "admin" || actorRole === "super_admin";

  const penugasan = await db.penugasanAsesor.findUniqueOrThrow({
    where: { id: penugasanId },
    include: { kegiatanPeserta: { include: { kegiatanJabatan: true } } },
  });
  if (!isSuperOrAdmin && penugasan.asesorId !== actorId) {
    throw new Error("Anda tidak ditugaskan untuk menilai peserta ini");
  }
  const statusJabatan = penugasan.kegiatanPeserta.kegiatanJabatan.status;
  const bolehSubmit = statusJabatan === "berlangsung" || (isSuperOrAdmin && statusJabatan === "review");
  if (!bolehSubmit) {
    throw new Error(
      statusJabatan === "final"
        ? "Target Jabatan ini sudah final — penilaian tidak lagi dapat disubmit"
        : statusJabatan === "review"
          ? "Target Jabatan ini sedang dalam tahap Review — masa penilaian asesor telah ditutup"
          : "Penilaian belum bisa disubmit — Target Jabatan belum berstatus \"Berlangsung\""
    );
  }

  // Kompetensi yang relevan = cakupan metode ini yang dikonfigurasi khusus
  // utk Target Jabatan ini (kegiatan_jabatan_metode_kompetensi, bab 1.6) —
  // bukan lagi kamus master metode_kompetensi apa adanya.
  const totalKompetensi = await db.kegiatanJabatanMetodeKompetensi.count({
    where: { kegiatanJabatanId: penugasan.kegiatanPeserta.kegiatanJabatanId, metodeId: penugasan.metodeId },
  });
  // Metode ini tidak (lagi) punya kompetensi terkonfigurasi utk Target
  // Jabatan ini — biasanya plotting yang nyangkut krn Metode-nya sudah
  // dilepas dari pilihan Target Jabatan (lihat simpanMetode). Tidak ada yang
  // bisa disubmit, bukan "0 dari 0 selesai".
  if (totalKompetensi === 0) {
    throw new Error("Simulasi ini tidak punya kompetensi yang dikonfigurasi untuk Target Jabatan ini — hubungi admin");
  }

  const penilaian = await db.penilaian.findMany({
    where: { kegiatanPesertaId: penugasan.kegiatanPesertaId, metodeId: penugasan.metodeId },
  });
  if (penilaian.length < totalKompetensi) {
    throw new Error(`Lengkapi penilaian semua ${totalKompetensi} kompetensi sebelum submit (baru ${penilaian.length})`);
  }

  await db.$transaction(async (tx) => {
    await tx.penilaian.updateMany({
      where: { kegiatanPesertaId: penugasan.kegiatanPesertaId, metodeId: penugasan.metodeId },
      data: { status: "submitted", submittedAt: new Date() },
    });
    await tx.auditLog.create({
      data: { userId: actorId, aksi: "penilaian.submit", entitas: "penugasan_asesor", entitasId: penugasanId },
    });
  });
}
