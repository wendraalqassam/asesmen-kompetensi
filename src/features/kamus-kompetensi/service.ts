import { db } from "@/server/db";
import { UbahKamusKompetensiSchema } from "@/features/kamus-kompetensi/schema";

export async function ubahKamusKompetensi(id: number, input: unknown, actorId: string) {
  const data = UbahKamusKompetensiSchema.parse(input);

  const duplikat = await db.kompetensi.findFirst({
    where: {
      kode: { equals: data.kode.trim(), mode: "insensitive" },
      id: { not: id },
    },
  });
  if (duplikat) throw new Error(`Kode "${data.kode}" sudah dipakai oleh kompetensi lain`);

  return db.$transaction(async (tx) => {
    const updated = await tx.kompetensi.update({
      where: { id },
      data: {
        nama: data.nama.trim(),
        kode: data.kode.trim().toUpperCase(),
        kategori: data.kategori,
        definisi: data.definisi?.trim() || null,
      },
    });

    for (const lvl of data.levels) {
      await tx.kompetensiLevel.upsert({
        where: {
          kompetensiId_level: {
            kompetensiId: id,
            level: lvl.level,
          },
        },
        update: {
          namaLevel: lvl.namaLevel?.trim() || null,
          deskripsi: lvl.deskripsi.trim(),
          indikator: lvl.indikator,
        },
        create: {
          kompetensiId: id,
          level: lvl.level,
          namaLevel: lvl.namaLevel?.trim() || null,
          deskripsi: lvl.deskripsi.trim(),
          indikator: lvl.indikator,
        },
      });
    }

    await tx.auditLog.create({
      data: {
        userId: actorId,
        aksi: "master.kamus_kompetensi.ubah",
        entitas: "kompetensi",
        entitasId: String(id),
        detail: { nama: data.nama, kode: data.kode },
      },
    });

    return updated;
  });
}

