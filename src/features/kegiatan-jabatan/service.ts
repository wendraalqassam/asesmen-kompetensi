import { db } from "@/server/db";
import {
  InputBuatKegiatanJabatanSchema,
  EditKegiatanJabatanSchema,
  SimpanKompetensiSimulasiSchema,
  SimpanLevelStandarKompetensiSchema,
  SimpanMetodeKompetensiSchema,
  SimpanMetodeSchema,
} from "@/features/kegiatan-jabatan/schema";
import { masalahKesiapanStatus, type TujuanPerbaikanStatus } from "@/features/kegiatan-jabatan/queries";
import { pengaturanTerkunci, statusBerikutnya, statusSebelumnya } from "@/features/kegiatan/service";

/**
 * Error majukanStatus yang bawa PETUNJUK KE MANA harus pergi utk
 * memperbaikinya (bukan cuma pesan teks) — beberapa validasi (mis. Bobot
 * Penilaian) perbaikannya di tab Ringkasan, yang lain (Plotting Asesor) di
 * tab Plotting sendiri. Tanpa ini, UI cuma bisa menebak/selalu mengarah ke
 * satu tempat yang sama walau errornya beda-beda tempat.
 */
export class ValidasiMajukanStatusError extends Error {
  constructor(
    message: string,
    public readonly tujuan: TujuanPerbaikanStatus,
  ) {
    super(message);
    this.name = "ValidasiMajukanStatusError";
  }
}

/**
 * Buat Target Jabatan baru dalam sebuah Kegiatan (docs/KONSEP-APLIKASI.md bab
 * 1.6). Metode diisi otomatis dari katalog master dan kompetensi simulasi
 * diisi SEMUA kompetensi aktif — keduanya cuma titik awal, admin bebas
 * mengubah lewat tab Ringkasan (simpanMetode / simpanKompetensiSimulasi).
 * Bobot Penilaian (bobot per sel metode x kompetensi) juga diisi default dari
 * kamus master metode_kompetensi (bobot per kompetensi diatur admin lewat
 * dialog "Atur Bobot per Kompetensi" di /master) — juga cuma titik awal, bisa
 * diubah lewat simpanMetodeKompetensi. Skala Nilai juga diisi dari template
 * default (features/master, kalau sudah diisi admin) dan diterapkan ke semua
 * kompetensi Target Jabatan ini — titik awal juga, bisa disusun ulang lewat
 * tab Nilai Indikator. Level Standar tiap kompetensi diisi dari
 * data.levelStandar (input form) — titik awal juga, bebas diedit per
 * kompetensi lewat simpanLevelStandarKompetensi.
 */
export async function buatKegiatanJabatan(kegiatanId: string, input: unknown, actorId: string | null) {
  const parsed = InputBuatKegiatanJabatanSchema.parse(input);
  const levelStandar = parsed.levelStandar ?? null;
  const daftarNama =
    "daftarNamaJabatan" in parsed
      ? parsed.daftarNamaJabatan
      : Array.isArray(parsed.namaJabatan)
        ? parsed.namaJabatan
        : [parsed.namaJabatan];

  await db.kegiatan.findUniqueOrThrow({ where: { id: kegiatanId } });

  return db.$transaction(async (tx) => {
    // Kompetensi nonaktif (lihat features/master) tidak ikut ditawarkan sbg
    // default Target Jabatan baru — admin masih bisa lihat/lepas kompetensi
    // nonaktif di Target Jabatan LAMA yang sudah memakainya, tapi Target
    // Jabatan baru mulai dari kompetensi aktif saja.
    const [metode, kompetensi] = await Promise.all([
      tx.metode.findMany({ orderBy: { urutan: "asc" } }),
      tx.kompetensi.findMany({ where: { aktif: true }, orderBy: { urutan: "asc" } }),
    ]);

    const metodeKompetensiDefault = await tx.metodeKompetensi.findMany({
      where: { kompetensiId: { in: kompetensi.map((k) => k.id) } },
    });

    const skalaDefault = await tx.skalaNilaiDefault.findFirst({ include: { opsi: true } });

    const hasilJabatan = [];

    for (const nama of daftarNama) {
      const jabatan = await tx.kegiatanJabatan.create({
        data: {
          kegiatanId,
          namaJabatan: nama,
          ...(levelStandar != null ? { levelStandar } : {}),
        },
      });

      if (metode.length > 0) {
        await tx.kegiatanJabatanMetode.createMany({
          data: metode.map((m) => ({ kegiatanJabatanId: jabatan.id, metodeId: m.id })),
        });
      }
      if (kompetensi.length > 0) {
        await tx.kegiatanJabatanKompetensi.createMany({
          data: kompetensi.map((k) => {
            const lvl = k.levelStandarDefault ?? levelStandar;
            return {
              kegiatanJabatanId: jabatan.id,
              kompetensiId: k.id,
              ...(lvl != null ? { levelStandar: lvl } : {}),
            };
          }),
        });
      }
      if (metodeKompetensiDefault.length > 0) {
        await tx.kegiatanJabatanMetodeKompetensi.createMany({
          data: metodeKompetensiDefault.map((mk) => ({
            kegiatanJabatanId: jabatan.id,
            metodeId: mk.metodeId,
            kompetensiId: mk.kompetensiId,
            bobot: mk.bobot,
          })),
        });
      }

      if (skalaDefault && kompetensi.length > 0) {
        const skala = await tx.kegiatanSkalaNilai.create({
          data: { kegiatanJabatanId: jabatan.id, nama: skalaDefault.nama },
        });
        if (skalaDefault.opsi.length > 0) {
          await tx.kegiatanSkalaNilaiOpsi.createMany({
            data: skalaDefault.opsi.map((o) => ({
              skalaNilaiId: skala.id,
              label: o.label,
              skor: o.skor,
              urutan: o.urutan,
            })),
          });
        }
        await tx.kegiatanKompetensiSkalaNilai.createMany({
          data: kompetensi.map((k) => ({ kegiatanJabatanId: jabatan.id, kompetensiId: k.id, skalaNilaiId: skala.id })),
        });
      }

      await tx.auditLog.create({
        data: { userId: actorId, aksi: "kegiatan_jabatan.buat", entitas: "kegiatan_jabatan", entitasId: jabatan.id },
      });

      hasilJabatan.push(jabatan);
    }

    return hasilJabatan.length === 1 ? hasilJabatan[0] : hasilJabatan;
  });
}

/**
 * Ubah nama jabatan & Level Standar Target Jabatan yang sudah ada. Level
 * Standar di SINI cuma nilai AWAL yang disalin ke kompetensi BARU saat
 * ditambahkan ke Kompetensi Simulasi — TIDAK mengubah level kompetensi yang
 * sudah ada (lihat KegiatanJabatanKompetensi.levelStandar, diedit lewat
 * simpanLevelStandarKompetensi). Tetap dikunci sejak status "berlangsung"
 * (lihat pengaturanTerkunci) karena kompetensi baru pun sudah tidak bisa
 * ditambahkan lagi setelah itu — Nama Jabatan (teks, tidak memengaruhi
 * hitungan) tetap bisa diubah kapan saja.
 */
export async function editKegiatanJabatan(kegiatanJabatanId: string, input: unknown, actorId: string | null) {
  const data = EditKegiatanJabatanSchema.parse(input);
  const sebelum = await db.kegiatanJabatan.findUniqueOrThrow({ where: { id: kegiatanJabatanId } });

  if (sebelum.status === "review" || sebelum.status === "final") {
    throw new Error(`Target Jabatan tidak dapat diubah lagi karena status sudah tahap ${sebelum.status}`);
  }

  if (pengaturanTerkunci(sebelum.status) && data.levelStandar !== sebelum.levelStandar) {
    throw new Error("Level Standar tidak bisa diubah lagi karena Target Jabatan ini sudah mulai berlangsung");
  }

  return db.$transaction(async (tx) => {
    const jabatan = await tx.kegiatanJabatan.update({
      where: { id: kegiatanJabatanId },
      data: { namaJabatan: data.namaJabatan, levelStandar: data.levelStandar },
    });

    await tx.auditLog.create({
      data: {
        userId: actorId,
        aksi: "kegiatan_jabatan.edit",
        entitas: "kegiatan_jabatan",
        entitasId: kegiatanJabatanId,
        detail: {
          dari: { namaJabatan: sebelum.namaJabatan, levelStandar: sebelum.levelStandar },
          ke: { namaJabatan: data.namaJabatan, levelStandar: data.levelStandar },
        },
      },
    });

    return jabatan;
  });
}

/**
 * Hapus Target Jabatan beserta seluruh data anaknya (metode, kompetensi,
 * bobot, skala nilai, peserta, plotting, penilaian — semua di-cascade lewat
 * FK, lihat schema.prisma). Cuma boleh selagi belum berlangsung — begitu
 * asesmen mulai berjalan, ada data penilaian/hasil yang tidak boleh hilang
 * diam-diam, jadi dikunci sama seperti pengaturan lain (pengaturanTerkunci).
 */
export async function hapusKegiatanJabatan(kegiatanJabatanId: string, actorId: string | null) {
  const jabatan = await db.kegiatanJabatan.findUniqueOrThrow({ where: { id: kegiatanJabatanId } });
  if (pengaturanTerkunci(jabatan.status)) {
    throw new Error(`Target Jabatan tidak dapat dihapus karena status sudah ${jabatan.status}.`);
  }

  await db.$transaction(async (tx) => {
    // Bersihkan relasi anak yang tidak memiliki cascade otomatis
    const pesertaList = await tx.kegiatanPeserta.findMany({
      where: { kegiatanJabatanId },
      select: { id: true },
    });
    const pesertaIds = pesertaList.map((p) => p.id);

    if (pesertaIds.length > 0) {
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

    const dokList = await tx.dokumen.findMany({
      where: { kegiatanJabatanId },
      select: { id: true },
    });
    const dokIds = dokList.map((d) => d.id);
    if (dokIds.length > 0) {
      await tx.dokumenTtd.deleteMany({ where: { dokumenId: { in: dokIds } } });
      await tx.dokumen.deleteMany({ where: { id: { in: dokIds } } });
    }

    await tx.kegiatanJabatanSnapshot.deleteMany({ where: { kegiatanJabatanId } });

    await tx.auditLog.create({
      data: {
        userId: actorId,
        aksi: "kegiatan_jabatan.hapus",
        entitas: "kegiatan_jabatan",
        entitasId: kegiatanJabatanId,
        detail: { namaJabatan: jabatan.namaJabatan },
      },
    });
    await tx.kegiatanJabatan.delete({ where: { id: kegiatanJabatanId } });
  });
}

/**
 * Majukan Target Jabatan ke tahap berikutnya (satu arah, tidak bisa mundur).
 * Sebelum masuk "persiapan" ATAU "berlangsung", konfigurasi dasar (Metode,
 * Kompetensi Simulasi, Bobot Penilaian tepat 100% per kompetensi) WAJIB
 * sudah benar — bukan cuma dicek di gerbang terakhir (finalisasi
 * review->final, lihat features/hasil/service.ts). Sebelum masuk
 * "berlangsung" khususnya, peserta & plotting asesor juga wajib lengkap
 * (setiap kombinasi peserta x metode yang butuh asesor sudah ada
 * asesornya) — kalau tidak, asesmen dibuka tapi asesor tidak tahu harus
 * menilai siapa. Input SJT juga wajib lengkap utk semua peserta sebelum
 * masuk "berlangsung" — SJT tidak terkunci status apa pun (admin boleh
 * mengisi kapan saja), jadi tidak ada alasan menunggu asesmen dibuka baru
 * mewajibkannya; dicek lagi sbg jaring pengaman kedua sebelum menutup ke
 * "review". Kalau baru ketahuan salah di ujung, Target Jabatan itu sudah
 * terlanjur "berlangsung" dengan Bobot Penilaian yang TERKUNCI
 * (pengaturanTerkunci) dan status yang tidak bisa mundur — jadi tidak ada
 * jalan memperbaikinya lagi. Kelengkapan penilaian ASESOR sendiri tetap
 * dicek di gerbang terakhir (finalisasiKegiatan, review->final), bukan di
 * sini.
 */
export async function majukanStatus(kegiatanJabatanId: string, actorId: string | null) {
  const jabatan = await db.kegiatanJabatan.findUniqueOrThrow({ where: { id: kegiatanJabatanId } });
  const berikutnya = statusBerikutnya(jabatan.status);
  if (!berikutnya) throw new Error("Target Jabatan sudah berada pada tahap akhir (final)");

  const masalah = await masalahKesiapanStatus(kegiatanJabatanId);
  if (masalah.length > 0) {
    // Lempar SEMUA masalah sekaligus (satu pesan gabungan) — bukan berhenti
    // di yang pertama, supaya admin tidak whack-a-mole klik berkali-kali.
    // Tujuan navigasi ikut yang PERTAMA (biasanya paling mendasar — mis.
    // Metode kosong otomatis bikin Bobot Penilaian ikut kosong juga).
    throw new ValidasiMajukanStatusError(
      `${masalah.map((m) => m.pesan).join(" — ")} — perbaiki sebelum melanjutkan ke tahap berikutnya`,
      masalah[0].tujuan,
    );
  }

  return db.$transaction(async (tx) => {
    const updated = await tx.kegiatanJabatan.update({
      where: { id: kegiatanJabatanId },
      data: { status: berikutnya },
    });
    await tx.auditLog.create({
      data: {
        userId: actorId,
        aksi: "kegiatan_jabatan.majukan_status",
        entitas: "kegiatan_jabatan",
        entitasId: kegiatanJabatanId,
        detail: { dari: jabatan.status, ke: berikutnya },
      },
    });
    return updated;
  });
}

/**
 * Kembalikan Target Jabatan satu tahap ke belakang (final -> review,
 * review -> berlangsung, berlangsung -> persiapan, persiapan -> draft).
 * Bila dikembalikan dari "final" ke "review", arsip snapshot hasil final
 * (hasil_peserta, hasil_kompetensi, kegiatan_jabatan_snapshot) dihapus agar
 * rekap kembali dihitung live dan grafik dashboard tetap konsisten, serta
 * dokumen rekap yang masih menunggu tanda tangan otomatis dibatalkan.
 * Seluruh penilaian yang sudah diinput asesor/admin tetap tersimpan utuh.
 */
export async function kembalikanStatus(
  kegiatanJabatanId: string,
  actorId: string | null,
  alasan?: string,
) {
  const jabatan = await db.kegiatanJabatan.findUniqueOrThrow({ where: { id: kegiatanJabatanId } });
  const sebelumnya = statusSebelumnya(jabatan.status);
  if (!sebelumnya) {
    throw new Error("Target Jabatan sudah berada pada tahap awal (draf)");
  }

  const alasanBersih = alasan?.trim() || undefined;

  return db.$transaction(async (tx) => {
    let jumlahDokumenDibatalkan = 0;

    if (jabatan.status === "final") {
      const pesertaList = await tx.kegiatanPeserta.findMany({
        where: { kegiatanJabatanId },
        select: { id: true },
      });
      const pesertaIds = pesertaList.map((p) => p.id);

      if (pesertaIds.length > 0) {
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

      await tx.kegiatanJabatanSnapshot.deleteMany({ where: { kegiatanJabatanId } });

      const batalDok = await tx.dokumen.updateMany({
        where: { kegiatanJabatanId, status: "menunggu_ttd" },
        data: { status: "dibatalkan" },
      });
      jumlahDokumenDibatalkan = batalDok.count;
    }

    const updated = await tx.kegiatanJabatan.update({
      where: { id: kegiatanJabatanId },
      data: { status: sebelumnya },
    });

    await tx.auditLog.create({
      data: {
        userId: actorId,
        aksi: "kegiatan_jabatan.kembalikan_status",
        entitas: "kegiatan_jabatan",
        entitasId: kegiatanJabatanId,
        detail: {
          dari: jabatan.status,
          ke: sebelumnya,
          ...(alasanBersih ? { alasan: alasanBersih } : {}),
          ...(jumlahDokumenDibatalkan > 0 ? { dokumenDibatalkan: jumlahDokumenDibatalkan } : {}),
        },
      },
    });

    return updated;
  });
}

/**
 * Ganti metode yang dipakai Target Jabatan ini (replace-semua) — TIDAK ada
 * bobot di sini lagi, cuma daftar pilihan (lihat simpanMetodeKompetensi utk
 * bobot per sel). Metode yang dilepas ikut membuang cakupannya di
 * kegiatan_jabatan_metode_kompetensi DAN Plotting Asesor
 * (penugasan_asesor) utk metode itu di seluruh peserta Target Jabatan ini —
 * kalau tidak, plotting jadi nyangkut (orphan): masih muncul di treeview
 * "Penilaian Saya" asesor sbg Simulasi yang bisa diklik, tapi isinya kosong
 * (0/0 kompetensi) krn cakupannya sudah terhapus duluan.
 */
export async function simpanMetode(kegiatanJabatanId: string, input: unknown, actorId: string | null) {
  const data = SimpanMetodeSchema.parse(input);
  const jabatan = await db.kegiatanJabatan.findUniqueOrThrow({ where: { id: kegiatanJabatanId } });
  if (pengaturanTerkunci(jabatan.status)) {
    throw new Error("Metode tidak bisa diubah lagi karena Target Jabatan ini sudah mulai berlangsung");
  }

  await db.$transaction(async (tx) => {
    await tx.kegiatanJabatanMetode.deleteMany({ where: { kegiatanJabatanId } });
    if (data.metodeIds.length > 0) {
      await tx.kegiatanJabatanMetode.createMany({
        data: data.metodeIds.map((metodeId) => ({ kegiatanJabatanId, metodeId })),
      });
    }
    const metodeDilepas = data.metodeIds.length > 0 ? { notIn: data.metodeIds } : undefined;
    await tx.kegiatanJabatanMetodeKompetensi.deleteMany({
      where: { kegiatanJabatanId, metodeId: metodeDilepas },
    });
    await tx.penugasanAsesor.deleteMany({
      where: { kegiatanPeserta: { kegiatanJabatanId }, metodeId: metodeDilepas },
    });
    await tx.auditLog.create({
      data: {
        userId: actorId,
        aksi: "kegiatan_jabatan.simpan_metode",
        entitas: "kegiatan_jabatan",
        entitasId: kegiatanJabatanId,
        detail: { metodeIds: data.metodeIds },
      },
    });
  });
}

/**
 * Ganti kompetensi yang dipakai simulasi Target Jabatan ini (subset dari
 * katalog master). BUKAN delete-all+recreate — kompetensi yang TETAP
 * terpilih mempertahankan Level Standar yang sudah diedit sebelumnya (lihat
 * KegiatanJabatanKompetensi.levelStandar); cuma kompetensi yang benar-benar
 * BARU yang diisi level dari kegiatan_jabatan.levelStandar (nilai awal).
 * Kompetensi yang dilepas ikut dibuang dari cakupan tiap metode di
 * kegiatan_jabatan_metode_kompetensi DAN pemetaan Skala Nilai-nya di
 * kegiatan_kompetensi_skala_nilai — kalau tidak, pemetaan itu nyangkut
 * (orphan) menunjuk kompetensi yang sudah bukan bagian Kompetensi Simulasi
 * lagi (pola bug yang sama dgn plotting asesor, lihat simpanMetode).
 */
export async function simpanKompetensiSimulasi(kegiatanJabatanId: string, input: unknown, actorId: string | null) {
  const data = SimpanKompetensiSimulasiSchema.parse(input);
  const jabatan = await db.kegiatanJabatan.findUniqueOrThrow({
    where: { id: kegiatanJabatanId },
    include: { kompetensi: true },
  });
  if (pengaturanTerkunci(jabatan.status)) {
    throw new Error("Kompetensi Simulasi tidak bisa diubah lagi karena Target Jabatan ini sudah mulai berlangsung");
  }

  const idSemulaPunyaLevel = new Set(jabatan.kompetensi.map((k) => k.kompetensiId));
  const kompetensiBaru = data.kompetensiIds.filter((id) => !idSemulaPunyaLevel.has(id));

  await db.$transaction(async (tx) => {
    await tx.kegiatanJabatanKompetensi.deleteMany({
      where: { kegiatanJabatanId, kompetensiId: { notIn: data.kompetensiIds } },
    });
    if (kompetensiBaru.length > 0) {
      const masterBaru = await tx.kompetensi.findMany({
        where: { id: { in: kompetensiBaru } },
        select: { id: true, levelStandarDefault: true },
      });
      const mapLevelDefault = new Map(masterBaru.map((m) => [m.id, m.levelStandarDefault]));
      await tx.kegiatanJabatanKompetensi.createMany({
        data: kompetensiBaru.map((kompetensiId) => {
          const lvl = mapLevelDefault.get(kompetensiId) ?? jabatan.levelStandar;
          return {
            kegiatanJabatanId,
            kompetensiId,
            ...(lvl != null ? { levelStandar: lvl } : {}),
          };
        }),
      });
    }
    await tx.kegiatanJabatanMetodeKompetensi.deleteMany({
      where: { kegiatanJabatanId, kompetensiId: { notIn: data.kompetensiIds } },
    });
    await tx.kegiatanKompetensiSkalaNilai.deleteMany({
      where: { kegiatanJabatanId, kompetensiId: { notIn: data.kompetensiIds } },
    });
    await tx.auditLog.create({
      data: {
        userId: actorId,
        aksi: "kegiatan_jabatan.simpan_kompetensi_simulasi",
        entitas: "kegiatan_jabatan",
        entitasId: kegiatanJabatanId,
        detail: { kompetensiIds: data.kompetensiIds },
      },
    });
  });
}

/**
 * Ubah Level Standar tiap kompetensi (independen per baris — TIDAK saling
 * ikut berubah, lihat KegiatanJabatanKompetensi.levelStandar). Dipakai tabel
 * Bobot Penilaian; tidak menyentuh kegiatan_jabatan.levelStandar (nilai awal
 * utk kompetensi baru, diedit lewat card Pengaturan/editKegiatanJabatan).
 */
export async function simpanLevelStandarKompetensi(kegiatanJabatanId: string, input: unknown, actorId: string | null) {
  const data = SimpanLevelStandarKompetensiSchema.parse(input);
  const jabatan = await db.kegiatanJabatan.findUniqueOrThrow({
    where: { id: kegiatanJabatanId },
    include: { kompetensi: true },
  });
  if (pengaturanTerkunci(jabatan.status)) {
    throw new Error("Level Standar tidak bisa diubah lagi karena Target Jabatan ini sudah mulai berlangsung");
  }

  const kompetensiValid = new Set(jabatan.kompetensi.map((k) => k.kompetensiId));
  for (const s of data.sel) {
    if (!kompetensiValid.has(s.kompetensiId)) throw new Error("Kompetensi di luar Kompetensi Simulasi Target Jabatan ini");
  }

  await db.$transaction(async (tx) => {
    for (const s of data.sel) {
      await tx.kegiatanJabatanKompetensi.update({
        where: { kegiatanJabatanId_kompetensiId: { kegiatanJabatanId, kompetensiId: s.kompetensiId } },
        data: { levelStandar: s.levelStandar },
      });
    }
    await tx.auditLog.create({
      data: {
        userId: actorId,
        aksi: "kegiatan_jabatan.simpan_level_standar_kompetensi",
        entitas: "kegiatan_jabatan",
        entitasId: kegiatanJabatanId,
        detail: { sel: data.sel },
      },
    });
  });
}

/**
 * Ganti Bobot Penilaian (bobot per sel metode x kompetensi) Target Jabatan
 * ini (replace-semua). Baris yang mengacu metode/kompetensi di luar yang
 * sudah dipilih Target Jabatan ini ditolak — sel hanya boleh subset dari
 * Metode dan Kompetensi Simulasi yang berlaku saat ini. Sel yang TIDAK
 * dikirim = metode itu tidak menilai kompetensi itu (bobot 0, dihapus).
 */
export async function simpanMetodeKompetensi(kegiatanJabatanId: string, input: unknown, actorId: string | null) {
  const data = SimpanMetodeKompetensiSchema.parse(input);
  const jabatan = await db.kegiatanJabatan.findUniqueOrThrow({
    where: { id: kegiatanJabatanId },
    include: { metode: true, kompetensi: true },
  });
  if (pengaturanTerkunci(jabatan.status)) {
    throw new Error("Bobot Penilaian tidak bisa diubah lagi karena Target Jabatan ini sudah mulai berlangsung");
  }

  const metodeValid = new Set(jabatan.metode.map((m) => m.metodeId));
  const kompetensiValid = new Set(jabatan.kompetensi.map((k) => k.kompetensiId));
  for (const s of data.sel) {
    if (!metodeValid.has(s.metodeId)) throw new Error("Metode di luar Metode Target Jabatan ini");
    if (!kompetensiValid.has(s.kompetensiId)) throw new Error("Kompetensi di luar Kompetensi Simulasi Target Jabatan ini");
  }

  await db.$transaction(async (tx) => {
    await tx.kegiatanJabatanMetodeKompetensi.deleteMany({ where: { kegiatanJabatanId } });
    if (data.sel.length > 0) {
      await tx.kegiatanJabatanMetodeKompetensi.createMany({
        data: data.sel.map((s) => ({
          kegiatanJabatanId,
          metodeId: s.metodeId,
          kompetensiId: s.kompetensiId,
          bobot: s.bobot,
        })),
      });
    }
    await tx.auditLog.create({
      data: {
        userId: actorId,
        aksi: "kegiatan_jabatan.simpan_metode_kompetensi",
        entitas: "kegiatan_jabatan",
        entitasId: kegiatanJabatanId,
        detail: { sel: data.sel },
      },
    });
  });
}

/**
 * Simpan Bobot Penilaian sekaligus Level Standar dalam satu transaksi atomik.
 * Memvalidasi bahwa:
 * 1. Target Jabatan belum berlangsung (tidak terkunci).
 * 2. Seluruh kompetensi terpilih memiliki total bobot tepat 100%.
 */
export async function simpanBobotDanLevel(
  kegiatanJabatanId: string,
  inputBobot: unknown,
  inputLevel: unknown,
  actorId: string | null,
) {
  const dataBobot = SimpanMetodeKompetensiSchema.parse(inputBobot);
  const dataLevel = SimpanLevelStandarKompetensiSchema.parse(inputLevel);

  const jabatan = await db.kegiatanJabatan.findUniqueOrThrow({
    where: { id: kegiatanJabatanId },
    include: { metode: true, kompetensi: { include: { kompetensi: true } } },
  });
  if (pengaturanTerkunci(jabatan.status)) {
    throw new Error("Bobot Penilaian tidak bisa diubah lagi karena Target Jabatan ini sudah mulai berlangsung");
  }

  // 1. Validasi kompetensi & metode & level standar
  const metodeValid = new Set(jabatan.metode.map((m) => m.metodeId));
  const kompetensiValid = new Set(jabatan.kompetensi.map((k) => k.kompetensiId));

  const levelMap = new Map<number, number>();
  for (const s of dataLevel.sel) {
    if (!kompetensiValid.has(s.kompetensiId)) {
      throw new Error("Kompetensi di luar Kompetensi Simulasi Target Jabatan ini");
    }
    if (!s.levelStandar || s.levelStandar < 1 || s.levelStandar > 5 || !Number.isInteger(s.levelStandar)) {
      throw new Error("Nilai Level Standar wajib diisi antara 1 sampai 5 dan tidak boleh 0");
    }
    levelMap.set(s.kompetensiId, s.levelStandar);
  }

  const levelBelumLengkap = jabatan.kompetensi.filter((k) => !levelMap.has(k.kompetensiId));
  if (levelBelumLengkap.length > 0) {
    const daftar = levelBelumLengkap.map((k) => k.kompetensi.nama).join(", ");
    throw new Error(`Level Standar belum diisi untuk: ${daftar}. Nilai wajib diisi antara 1 sampai 5.`);
  }

  for (const s of dataBobot.sel) {
    if (!metodeValid.has(s.metodeId)) throw new Error("Metode di luar Metode Target Jabatan ini");
    if (!kompetensiValid.has(s.kompetensiId)) {
      throw new Error("Kompetensi di luar Kompetensi Simulasi Target Jabatan ini");
    }
  }

  // 2. Validasi wajib 100% per kompetensi
  const totalPerKompetensi: Record<number, number> = {};
  for (const s of dataBobot.sel) {
    totalPerKompetensi[s.kompetensiId] = (totalPerKompetensi[s.kompetensiId] ?? 0) + s.bobot;
  }
  const belumPas = jabatan.kompetensi.filter((k) => (totalPerKompetensi[k.kompetensiId] ?? 0) !== 100);
  if (belumPas.length > 0) {
    const rincian = belumPas
      .map((k) => `${k.kompetensi.nama} (${totalPerKompetensi[k.kompetensiId] ?? 0}%)`)
      .join(", ");
    throw new Error(
      `Total bobot setiap kompetensi wajib tepat 100%. Belum sesuai: ${rincian}`,
    );
  }

  await db.$transaction(async (tx) => {
    // Simpan Level Standar
    for (const s of dataLevel.sel) {
      await tx.kegiatanJabatanKompetensi.update({
        where: { kegiatanJabatanId_kompetensiId: { kegiatanJabatanId, kompetensiId: s.kompetensiId } },
        data: { levelStandar: s.levelStandar },
      });
    }

    // Simpan Bobot
    await tx.kegiatanJabatanMetodeKompetensi.deleteMany({ where: { kegiatanJabatanId } });
    if (dataBobot.sel.length > 0) {
      await tx.kegiatanJabatanMetodeKompetensi.createMany({
        data: dataBobot.sel.map((s) => ({
          kegiatanJabatanId,
          metodeId: s.metodeId,
          kompetensiId: s.kompetensiId,
          bobot: s.bobot,
        })),
      });
    }

    await tx.auditLog.create({
      data: {
        userId: actorId,
        aksi: "kegiatan_jabatan.simpan_bobot_dan_level",
        entitas: "kegiatan_jabatan",
        entitasId: kegiatanJabatanId,
        detail: { bobot: dataBobot.sel, level: dataLevel.sel },
      },
    });
  });
}
