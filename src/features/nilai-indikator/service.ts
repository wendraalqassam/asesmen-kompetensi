import { db } from "@/server/db";
import { SimpanSkalaNilaiSchema } from "@/features/nilai-indikator/schema";
import { pengaturanTerkunci } from "@/features/kegiatan/service";

/**
 * Buat Skala Nilai baru, atau perbarui yang sudah ada (nama + opsi), lalu
 * petakan ke kompetensi terpilih. Saat EDIT skala yang sudah ada, kompetensi
 * yang dicentang otomatis DIPINDAH dari skala lain (bukan digandakan) karena
 * satu kompetensi hanya boleh terhubung ke satu skala aktif per Target
 * Jabatan. Saat BUAT BARU (skalaNilaiId null), kompetensi yang sudah
 * terpetakan ke skala lain DITOLAK (bukan dipindah diam-diam) — admin harus
 * lepas dulu dari skala asalnya (lewat form edit skala itu) baru bisa
 * dipetakan ke skala baru ini, supaya tidak tidak sengaja "mencuri"
 * kompetensi dari skala lain saat cuma bermaksud membuat skala baru.
 * Kompetensi yang sebelumnya memakai skala INI tapi tidak lagi dicentang
 * akan dilepas (kehilangan skala, bukan dihapus datanya). Dikunci sejak
 * status "berlangsung" — sama seperti pengaturan lain di tab Ringkasan.
 */
export async function simpanSkalaNilai(
  kegiatanJabatanId: string,
  skalaNilaiId: string | null,
  input: unknown,
  actorId: string,
) {
  const data = SimpanSkalaNilaiSchema.parse(input);
  const jabatan = await db.kegiatanJabatan.findUniqueOrThrow({ where: { id: kegiatanJabatanId } });
  if (pengaturanTerkunci(jabatan.status)) {
    throw new Error("Nilai Indikator tidak bisa diubah lagi karena Target Jabatan ini sudah mulai berlangsung");
  }

  if (skalaNilaiId === null) {
    const sudahTerpetakan = await db.kegiatanKompetensiSkalaNilai.findMany({
      where: { kegiatanJabatanId, kompetensiId: { in: data.kompetensiIds } },
      include: { kompetensi: { select: { nama: true } } },
    });
    if (sudahTerpetakan.length > 0) {
      throw new Error(
        `Kompetensi berikut sudah punya Skala Nilai lain, lepas dulu sebelum dipetakan ke sini: ${sudahTerpetakan
          .map((t) => t.kompetensi.nama)
          .join(", ")}`,
      );
    }
  }

  return db.$transaction(async (tx) => {
    const skala = skalaNilaiId
      ? await tx.kegiatanSkalaNilai.update({ where: { id: skalaNilaiId }, data: { nama: data.nama } })
      : await tx.kegiatanSkalaNilai.create({ data: { kegiatanJabatanId, nama: data.nama } });

    // --- Opsi: diff update/create/delete, cegah hapus yang sudah dipakai penilaian ---
    const existingOpsi = await tx.kegiatanSkalaNilaiOpsi.findMany({ where: { skalaNilaiId: skala.id } });
    const idDikirim = new Set(data.opsi.filter((o) => o.id).map((o) => o.id));
    const opsiDihapus = existingOpsi.filter((o) => !idDikirim.has(o.id));

    if (opsiDihapus.length > 0) {
      const dipakai = await tx.penilaian.count({ where: { skalaNilaiOpsiId: { in: opsiDihapus.map((o) => o.id) } } });
      if (dipakai > 0) {
        throw new Error("Tidak dapat menghapus opsi yang sudah dipakai pada penilaian yang tersimpan");
      }
      await tx.kegiatanSkalaNilaiOpsi.deleteMany({ where: { id: { in: opsiDihapus.map((o) => o.id) } } });
    }

    for (const o of data.opsi) {
      if (o.id) {
        await tx.kegiatanSkalaNilaiOpsi.update({
          where: { id: o.id },
          data: { label: o.label, skor: o.skor, urutan: o.urutan },
        });
      } else {
        await tx.kegiatanSkalaNilaiOpsi.create({
          data: { skalaNilaiId: skala.id, label: o.label, skor: o.skor, urutan: o.urutan },
        });
      }
    }

    // --- Pemetaan kompetensi: pindahkan yg dicentang ke skala ini, lepas yg tak lagi dicentang ---
    for (const kompetensiId of data.kompetensiIds) {
      await tx.kegiatanKompetensiSkalaNilai.upsert({
        where: { kegiatanJabatanId_kompetensiId: { kegiatanJabatanId, kompetensiId } },
        update: { skalaNilaiId: skala.id },
        create: { kegiatanJabatanId, kompetensiId, skalaNilaiId: skala.id },
      });
    }
    await tx.kegiatanKompetensiSkalaNilai.deleteMany({
      where: { kegiatanJabatanId, skalaNilaiId: skala.id, kompetensiId: { notIn: data.kompetensiIds } },
    });

    await tx.auditLog.create({
      data: {
        userId: actorId,
        aksi: skalaNilaiId ? "skala_nilai.perbarui" : "skala_nilai.buat",
        entitas: "kegiatan_skala_nilai",
        entitasId: skala.id,
        detail: { nama: data.nama, jumlahOpsi: data.opsi.length, kompetensiIds: data.kompetensiIds },
      },
    });

    return skala;
  });
}

export interface HasilHapusSkala {
  kompetensiTerlepas: string[];
}

/**
 * Hapus Skala Nilai — ditolak bila salah satu opsinya sudah dipakai penilaian
 * tersimpan, atau Target Jabatan pemiliknya sudah mulai berlangsung.
 */
export async function hapusSkalaNilai(skalaNilaiId: string, actorId: string): Promise<HasilHapusSkala> {
  const skala = await db.kegiatanSkalaNilai.findUniqueOrThrow({
    where: { id: skalaNilaiId },
    include: { kegiatanJabatan: { select: { status: true } } },
  });
  if (pengaturanTerkunci(skala.kegiatanJabatan.status)) {
    throw new Error("Nilai Indikator tidak bisa diubah lagi karena Target Jabatan ini sudah mulai berlangsung");
  }

  const opsi = await db.kegiatanSkalaNilaiOpsi.findMany({ where: { skalaNilaiId }, select: { id: true } });
  const dipakai = await db.penilaian.count({ where: { skalaNilaiOpsiId: { in: opsi.map((o) => o.id) } } });
  if (dipakai > 0) {
    throw new Error("Tidak dapat menghapus Skala Nilai yang opsinya sudah dipakai pada penilaian tersimpan");
  }

  const terpetakan = await db.kegiatanKompetensiSkalaNilai.findMany({
    where: { skalaNilaiId },
    include: { kompetensi: { select: { nama: true } } },
  });

  await db.$transaction(async (tx) => {
    await tx.kegiatanSkalaNilai.delete({ where: { id: skalaNilaiId } }); // cascade: opsi + pemetaan
    await tx.auditLog.create({
      data: { userId: actorId, aksi: "skala_nilai.hapus", entitas: "kegiatan_skala_nilai", entitasId: skalaNilaiId },
    });
  });

  return { kompetensiTerlepas: terpetakan.map((t) => t.kompetensi.nama) };
}
