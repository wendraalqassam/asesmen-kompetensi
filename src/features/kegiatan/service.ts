import { db } from "@/server/db";
import type { StatusKegiatan } from "@/generated/prisma/client";
import { BuatKegiatanSchema } from "@/features/kegiatan/schema";

/** Urutan tahap workflow Target Jabatan — sumber kebenaran tunggal (docs/KONSEP-APLIKASI.md 4.4). */
const URUTAN_STATUS: StatusKegiatan[] = ["draft", "persiapan", "berlangsung", "review", "final"];

export function statusBerikutnya(status: StatusKegiatan): StatusKegiatan | null {
  const idx = URUTAN_STATUS.indexOf(status);
  return idx >= 0 && idx < URUTAN_STATUS.length - 1 ? URUTAN_STATUS[idx + 1] : null;
}

export function statusSebelumnya(status: StatusKegiatan): StatusKegiatan | null {
  const idx = URUTAN_STATUS.indexOf(status);
  return idx > 0 ? URUTAN_STATUS[idx - 1] : null;
}

/**
 * Sejak status "berlangsung" (asesor mulai menilai), pengaturan yang
 * memengaruhi perhitungan hasil (Level Standar, Metode & Bobot, Kompetensi
 * Simulasi, Kompetensi per Metode) dikunci — mengubahnya di tengah asesmen
 * berjalan bisa bikin data yang sudah disubmit asesor jadi tidak konsisten
 * (skor dihitung ulang diam-diam, atau submit yang tadinya lengkap jadi
 * dianggap kurang). Nama Jabatan (teks, tidak memengaruhi hitungan) TIDAK
 * ikut dikunci.
 */
export function pengaturanTerkunci(status: StatusKegiatan): boolean {
  return status !== "draft" && status !== "persiapan";
}

/** Ringkasan status seluruh Target Jabatan dalam satu Kegiatan, mis. "2/3 final". */
export function ringkasanStatusJabatan(jabatan: { status: StatusKegiatan }[]): string {
  if (jabatan.length === 0) return "Belum ada Target Jabatan";
  const final = jabatan.filter((j) => j.status === "final").length;
  return `${final}/${jabatan.length} final`;
}

/**
 * Buat Kegiatan — wadah batch saja (judul, tujuan, tanggal). Jabatan target,
 * metode & bobot, kompetensi simulasi, dan peserta semua diatur belakangan
 * per Target Jabatan (lihat features/kegiatan-jabatan, docs/KONSEP-APLIKASI.md
 * bab 1.6).
 */
export async function buatKegiatan(input: unknown, actorId: string | null) {
  const data = BuatKegiatanSchema.parse(input);

  return db.$transaction(async (tx) => {
    const kegiatan = await tx.kegiatan.create({
      data: {
        judul: data.judul,
        tujuan: data.tujuan,
        tanggalMulai: data.tanggalMulai,
        tanggalSelesai: data.tanggalSelesai,
        createdById: actorId,
      },
    });

    await tx.auditLog.create({
      data: { userId: actorId, aksi: "kegiatan.buat", entitas: "kegiatan", entitasId: kegiatan.id },
    });

    return kegiatan;
  });
}

/**
 * Hapus Kegiatan beserta SEMUA Target Jabatan di dalamnya.
 * Ditolak HANYA jika ada Target Jabatan yang sedang "berlangsung" (sedang dinilai asesor).
 * Jika sedang berlangsung, admin harus menutup asesmen ke tahap "review" terlebih dahulu.
 * Kegiatan dengan status draft, persiapan, review, atau final dapat dihapus oleh admin.
 */
export async function hapusKegiatan(kegiatanId: string, actorId: string | null) {
  const kegiatan = await db.kegiatan.findUniqueOrThrow({
    where: { id: kegiatanId },
    include: { jabatan: { select: { id: true, status: true } } },
  });

  if (kegiatan.jabatan.some((j) => pengaturanTerkunci(j.status))) {
    throw new Error(
      "Kegiatan tidak dapat dihapus karena ada Target Jabatan yang sudah berlangsung, review, atau final.",
    );
  }

  const jabatanIds = kegiatan.jabatan.map((j) => j.id);

  await db.$transaction(async (tx) => {
    // Bersihkan relasi anak yang tidak memiliki onDelete: Cascade otomatis
    if (jabatanIds.length > 0) {
      const pesertaList = await tx.kegiatanPeserta.findMany({
        where: { kegiatanJabatanId: { in: jabatanIds } },
        select: { id: true },
      });
      const pesertaIds = pesertaList.map((p) => p.id);

      if (pesertaIds.length > 0) {
        // Hapus hasil kompetensi dan hasil peserta
        const hasilList = await tx.hasilPeserta.findMany({
          where: { kegiatanPesertaId: { in: pesertaIds } },
          select: { id: true },
        });
        const hasilIds = hasilList.map((h) => h.id);
        if (hasilIds.length > 0) {
          await tx.hasilKompetensi.deleteMany({ where: { hasilPesertaId: { in: hasilIds } } });
          await tx.hasilPeserta.deleteMany({ where: { id: { in: hasilIds } } });
        }
      }

      // Hapus dokumen ttd dan dokumen
      const dokList = await tx.dokumen.findMany({
        where: { kegiatanJabatanId: { in: jabatanIds } },
        select: { id: true },
      });
      const dokIds = dokList.map((d) => d.id);
      if (dokIds.length > 0) {
        await tx.dokumenTtd.deleteMany({ where: { dokumenId: { in: dokIds } } });
        await tx.dokumen.deleteMany({ where: { id: { in: dokIds } } });
      }

      // Hapus snapshot
      await tx.kegiatanJabatanSnapshot.deleteMany({ where: { kegiatanJabatanId: { in: jabatanIds } } });
    }

    await tx.auditLog.create({
      data: {
        userId: actorId,
        aksi: "kegiatan.hapus",
        entitas: "kegiatan",
        entitasId: kegiatanId,
        detail: { judul: kegiatan.judul, jumlahJabatan: kegiatan.jabatan.length },
      },
    });

    await tx.kegiatan.delete({ where: { id: kegiatanId } });
  });
}
