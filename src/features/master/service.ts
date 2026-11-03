import { db } from "@/server/db";
import { BuatKompetensiSchema, SimpanBobotDefaultSchema, SimpanSkalaNilaiDefaultSchema } from "@/features/master/schema";

/**
 * Ganti seluruh kamus bobot default metode x kompetensi (replace-semua,
 * lintas metode sekaligus) — hanya berlaku utk Target Jabatan yang dibuat
 * setelah ini (buatKegiatanJabatan menyalin bobot ini ke
 * kegiatan_jabatan_metode_kompetensi saat itu juga). Target Jabatan yang
 * sudah ada tidak ikut berubah. Sel yang tak dikirim = metode itu tidak
 * mencakup kompetensi itu secara default (dihapus dari kamus).
 */
export async function simpanBobotDefault(input: unknown, actorId: string) {
  const data = SimpanBobotDefaultSchema.parse(input);

  const kompetensiAktif = await db.kompetensi.findMany({ where: { aktif: true } });
  const totalPerKompetensi: Record<number, number> = {};
  for (const s of data.sel) {
    totalPerKompetensi[s.kompetensiId] = (totalPerKompetensi[s.kompetensiId] ?? 0) + s.bobot;
  }

  const daftarLevel = data.level ?? [];
  const adaLevelDiisi = daftarLevel.some((l) => l.levelStandar != null);
  const sedangResetSemua = data.sel.length === 0 && !adaLevelDiisi;

  if (!sedangResetSemua) {
    const levelMap = new Map<number, number | null>(daftarLevel.map((l) => [l.kompetensiId, l.levelStandar]));
    const levelBelumLengkap = kompetensiAktif.filter((k) => {
      const val = levelMap.get(k.id);
      return val == null || val < 1 || val > 5 || !Number.isInteger(val);
    });
    if (levelBelumLengkap.length > 0) {
      const daftar = levelBelumLengkap.map((k) => k.nama).join(", ");
      throw new Error(`Level Standar wajib diisi (1 - 5) untuk semua kompetensi: ${daftar}`);
    }
  }

  // Jika ada bobot yang diisi (data.sel.length > 0), setiap kompetensi aktif wajib tepat 100%.
  // Jika seluruh sel kosong (data.sel.length === 0), template default dikosongkan (semua 0).
  if (data.sel.length > 0) {
    const belumPas = kompetensiAktif.filter((k) => (totalPerKompetensi[k.id] ?? 0) !== 100);
    if (belumPas.length > 0) {
      const rincian = belumPas.map((k) => `${k.nama} (${totalPerKompetensi[k.id] ?? 0}%)`).join(", ");
      throw new Error(`Masih ada bobot yang belum 100%: ${rincian}`);
    }
  }

  await db.$transaction(async (tx) => {
    for (const l of daftarLevel) {
      await tx.kompetensi.update({
        where: { id: l.kompetensiId },
        data: { levelStandarDefault: l.levelStandar },
      });
    }
    await tx.metodeKompetensi.deleteMany();
    if (data.sel.length > 0) {
      await tx.metodeKompetensi.createMany({
        data: data.sel.map((s) => ({ metodeId: s.metodeId, kompetensiId: s.kompetensiId, bobot: s.bobot })),
      });
    }
    await tx.auditLog.create({
      data: {
        userId: actorId,
        aksi: "master.metode_kompetensi.simpan_bobot_default",
        entitas: "metode_kompetensi",
        detail: { sel: data.sel, level: daftarLevel },
      },
    });
  });
}

/** Tambah kompetensi baru ke katalog master — id & urutan disambung otomatis dari yang terbesar saat ini. */
export async function buatKompetensi(input: unknown, actorId: string) {
  const data = BuatKompetensiSchema.parse(input);

  const sudahAda = await db.kompetensi.findUnique({ where: { kode: data.kode } });
  if (sudahAda) throw new Error(`Kode "${data.kode}" sudah dipakai kompetensi lain`);

  const terbesar = await db.kompetensi.aggregate({ _max: { id: true, urutan: true } });
  const id = (terbesar._max.id ?? 0) + 1;
  const urutan = (terbesar._max.urutan ?? 0) + 1;

  const kompetensi = await db.kompetensi.create({
    data: { id, kode: data.kode, nama: data.nama, urutan, kategori: data.kategori },
  });
  await db.auditLog.create({
    data: { userId: actorId, aksi: "master.kompetensi.buat", entitas: "kompetensi", entitasId: String(id), detail: data },
  });
  return kompetensi;
}

/**
 * Aktif/nonaktifkan kompetensi — BUKAN hapus permanen. Nonaktif berarti
 * tidak lagi ditawarkan sbg pilihan baru di Kompetensi Simulasi Target
 * Jabatan (features/kegiatan-jabatan), tapi Target Jabatan yang sudah
 * memakainya, data penilaian, dan snapshot hasil tetap utuh tak berubah.
 */
export async function ubahStatusKompetensi(id: number, aktif: boolean, actorId: string) {
  const kompetensi = await db.kompetensi.update({ where: { id }, data: { aktif } });
  await db.auditLog.create({
    data: {
      userId: actorId,
      aksi: "master.kompetensi.ubah_status",
      entitas: "kompetensi",
      entitasId: String(id),
      detail: { aktif },
    },
  });
  return kompetensi;
}

/**
 * Simpan template Skala Nilai default (singleton — cuma satu, dipakai sbg
 * titik awal Target Jabatan baru, lihat kegiatan-jabatan/service.ts
 * buatKegiatanJabatan). Beda dgn Skala Nilai per Target Jabatan, di sini
 * TIDAK ada pengecekan "opsi sudah dipakai penilaian" karena baris default
 * tidak pernah dirujuk langsung — nilainya cuma DISALIN saat Target Jabatan
 * baru dibuat, jadi mengubah/menghapus opsi di sini tidak menyentuh data
 * historis mana pun.
 */
export async function simpanSkalaNilaiDefault(input: unknown, actorId: string) {
  const data = SimpanSkalaNilaiDefaultSchema.parse(input);

  return db.$transaction(async (tx) => {
    const sebelum = await tx.skalaNilaiDefault.findFirst();
    const skala = sebelum
      ? await tx.skalaNilaiDefault.update({ where: { id: sebelum.id }, data: { nama: data.nama } })
      : await tx.skalaNilaiDefault.create({ data: { nama: data.nama } });

    const existingOpsi = await tx.skalaNilaiDefaultOpsi.findMany({ where: { skalaNilaiDefaultId: skala.id } });
    const idDikirim = new Set(data.opsi.filter((o) => o.id).map((o) => o.id));
    const idDihapus = existingOpsi.filter((o) => !idDikirim.has(o.id)).map((o) => o.id);
    if (idDihapus.length > 0) {
      await tx.skalaNilaiDefaultOpsi.deleteMany({ where: { id: { in: idDihapus } } });
    }

    for (const o of data.opsi) {
      if (o.id) {
        await tx.skalaNilaiDefaultOpsi.update({
          where: { id: o.id },
          data: { label: o.label, skor: o.skor, urutan: o.urutan },
        });
      } else {
        await tx.skalaNilaiDefaultOpsi.create({
          data: { skalaNilaiDefaultId: skala.id, label: o.label, skor: o.skor, urutan: o.urutan },
        });
      }
    }

    await tx.auditLog.create({
      data: {
        userId: actorId,
        aksi: "master.skala_nilai_default.simpan",
        entitas: "skala_nilai_default",
        entitasId: skala.id,
        detail: { nama: data.nama, jumlahOpsi: data.opsi.length },
      },
    });

    return skala;
  });
}
