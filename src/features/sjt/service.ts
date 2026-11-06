import ExcelJS from "exceljs";
import { db } from "@/server/db";
import { ImportSkorSjtBanyakSchema, SkorSjtSchema, type SkorSjtInput } from "@/features/sjt/schema";
import { daftarPesertaKegiatan } from "@/features/peserta/queries";
import { kompetensiTerpilihJabatan } from "@/features/kegiatan-jabatan/queries";
import { skorSjtKegiatan } from "@/features/sjt/queries";

const METODE_SJT = 1;

function opsUpsertSkorSjt(kegiatanPesertaId: string, data: SkorSjtInput, actorId: string) {
  return data.map((d) =>
    db.penilaian.upsert({
      where: {
        kegiatanPesertaId_metodeId_kompetensiId: {
          kegiatanPesertaId,
          metodeId: METODE_SJT,
          kompetensiId: d.kompetensiId,
        },
      },
      update: { skor: d.skor, dinilaiOlehId: actorId, status: "submitted", submittedAt: new Date() },
      create: {
        kegiatanPesertaId,
        metodeId: METODE_SJT,
        kompetensiId: d.kompetensiId,
        dinilaiOlehId: actorId,
        skor: d.skor,
        status: "submitted",
        submittedAt: new Date(),
      },
    }),
  );
}

/**
 * Simpan skor SJT — transkripsi langsung dari tes eksternal oleh admin,
 * bukan hasil checklist indikator seperti metode asesor. Tanpa mekanisme
 * kunci (admin boleh mengoreksi kapan saja, berbeda dari penilaian asesor
 * yang mengunci setelah submit) karena akuntabilitasnya berbeda: ini
 * transkripsi angka final dari instrumen eksternal, bukan atestasi personal.
 */
export async function simpanSkorSjt(kegiatanPesertaId: string, input: unknown, actorId: string) {
  const data = SkorSjtSchema.parse(input);
  const kp = await db.kegiatanPeserta.findUniqueOrThrow({
    where: { id: kegiatanPesertaId },
    include: { kegiatanJabatan: true },
  });

  if (kp.kegiatanJabatan.status === "review" || kp.kegiatanJabatan.status === "final") {
    throw new Error(`Skor SJT tidak dapat diubah karena status kegiatan sudah tahap ${kp.kegiatanJabatan.status}`);
  }

  await db.$transaction(opsUpsertSkorSjt(kegiatanPesertaId, data, actorId));

  await db.auditLog.create({
    data: {
      userId: actorId,
      aksi: "sjt.simpan",
      entitas: "kegiatan_peserta",
      entitasId: kegiatanPesertaId,
      detail: { jumlahKompetensi: data.length },
    },
  });
}

// ===== Import massal via Excel =====

const MAX_BARIS_IMPORT = 1000;

function selTeks(cell: ExcelJS.Cell): string | undefined {
  const v = cell.value;
  if (v === null || v === undefined) return undefined;
  let teks: string;
  if (v instanceof Date) {
    teks = v.toLocaleDateString("id-ID");
  } else if (typeof v === "object" && "richText" in v) {
    teks = v.richText.map((r) => r.text).join("");
  } else if (typeof v === "object" && "text" in v) {
    teks = String(v.text);
  } else {
    teks = String(v);
  }
  teks = teks.trim();
  return teks === "" ? undefined : teks;
}

/**
 * Bikin file Excel template khusus Target Jabatan ini — kolom kompetensi
 * dinamis (mengikuti Kompetensi Simulasi jabatan itu, bukan katalog tetap
 * spt template peserta) dan baris peserta yang sudah terdaftar SUDAH
 * diprefill (NIP + Nama, plus skor yang sudah ada kalau sudah pernah
 * diinput) — supaya admin tinggal melengkapi/mengoreksi angka yang kurang,
 * bukan mengetik ulang identitas peserta dari nol.
 */
export async function templateImportSkorSjtBuffer(kegiatanJabatanId: string) {
  const [peserta, kompetensi, skorMap] = await Promise.all([
    daftarPesertaKegiatan(kegiatanJabatanId),
    kompetensiTerpilihJabatan(kegiatanJabatanId),
    skorSjtKegiatan(kegiatanJabatanId),
  ]);

  const wb = new ExcelJS.Workbook();
  wb.creator = "Penilaian Kompetensi";
  wb.created = new Date();
  const ws = wb.addWorksheet("Input SJT");

  ws.addRow(["Nama Peserta", "NIP", ...kompetensi.map((k) => k.kode)]).font = { bold: true };
  ws.getColumn(1).width = 28;
  ws.getColumn(2).numFmt = "@"; // paksa kolom NIP jadi format Teks — cegah presisi 18 digit rusak jadi angka
  ws.getColumn(2).width = 22;
  kompetensi.forEach((_, idx) => {
    ws.getColumn(3 + idx).width = 16;
  });

  for (const kp of peserta) {
    const skorPeserta = skorMap.get(kp.id) ?? {};
    ws.addRow([kp.peserta.nama, kp.peserta.nip, ...kompetensi.map((k) => skorPeserta[k.id] ?? null)]);
  }

  return Buffer.from(await wb.xlsx.writeBuffer());
}

export type StatusBarisImportSjt = "valid" | "duplikat" | "error";

export interface BarisPreviewImportSjt {
  baris: number;
  nip: string;
  nama: string;
  kegiatanPesertaId?: string;
  /** Buat ditampilkan di tabel pratinjau — kode kompetensi + nilai yang terbaca. */
  skorTampil: { kode: string; nilai: number }[];
  /** Payload siap kirim ke importSkorSjtBanyak kalau baris ini valid. */
  skor: SkorSjtInput;
  status: StatusBarisImportSjt;
  /** false = tidak bisa dicentang sama sekali (error, atau salah satu dari NIP kembar dalam file). */
  bisaDicentang: boolean;
  pesan?: string;
}

/**
 * Baca file Excel yang diunggah, validasi tiap baris — TIDAK menyimpan apa
 * pun ke database, cuma pratinjau. Beda dgn import peserta: di sini TIDAK
 * ada konsep "sudah terdaftar = ditolak" (SJT boleh ditimpa kapan saja,
 * sama seperti input manual per baris), jadi "duplikat" di sini cuma berarti
 * NIP muncul lebih dari sekali DALAM FILE yang sama — baris pertama yang
 * dipakai, sisanya ditandai tapi tidak bisa dipilih. Kolom kompetensi
 * dicocokkan lewat KODE di header (bukan posisi kolom), supaya tetap valid
 * walau urutan kompetensi berubah sejak template diunduh.
 */
export async function previewImportSkorSjt(kegiatanJabatanId: string, buffer: Buffer): Promise<BarisPreviewImportSjt[]> {
  await db.kegiatanJabatan.findUniqueOrThrow({ where: { id: kegiatanJabatanId } });

  const [peserta, kompetensi] = await Promise.all([
    daftarPesertaKegiatan(kegiatanJabatanId),
    kompetensiTerpilihJabatan(kegiatanJabatanId),
  ]);
  const pesertaPerNip = new Map(peserta.map((kp) => [kp.peserta.nip, kp]));
  const kompetensiPerKode = new Map(kompetensi.map((k) => [k.kode, k]));

  const wb = new ExcelJS.Workbook();
  // exceljs.load(buffer: Buffer) — exceljs punya @types/node@14 bawaan
  // sendiri (transitif via fast-csv) yg beda dari @types/node root project,
  // jadi TypeScript melihat dua definisi Buffer yg tak identik walau sama
  // persis saat runtime. Tidak ada workaround type-level yg bersih utk ini
  // (sudah dicoba cast eksplisit, tetap konflik) — @ts-expect-error dgn
  // alasan spesifik lebih jujur drpd cast yg toh tidak menghilangkan akar masalah.
  // @ts-expect-error - lihat komentar di atas: konflik @types/node ganda milik exceljs, bukan bug nyata
  await wb.xlsx.load(buffer);
  const ws = wb.worksheets[0];
  if (!ws) throw new Error("File Excel tidak punya sheet apa pun");

  // Deteksi urutan kolom: template baru (1 = Nama Peserta, 2 = NIP) atau template lama (1 = NIP, 2 = Nama)
  const h1 = (selTeks(ws.getRow(1).getCell(1)) ?? "").toLowerCase();
  const nipDiKolom1 = h1 === "nip";
  const colNama = nipDiKolom1 ? 2 : 1;
  const colNip = nipDiKolom1 ? 1 : 2;

  const kolomKompetensi: { kolom: number; kompetensiId: number; kode: string }[] = [];
  ws.getRow(1).eachCell((cell, kolomKe) => {
    if (kolomKe <= 2) return; // 1 & 2 = Nama Peserta & NIP
    const kode = selTeks(cell);
    const k = kode ? kompetensiPerKode.get(kode) : undefined;
    if (k) kolomKompetensi.push({ kolom: kolomKe, kompetensiId: k.id, kode: k.kode });
  });
  if (kolomKompetensi.length === 0) {
    throw new Error("Tidak ada kolom kompetensi yang dikenali di header file ini — unduh ulang template terbaru");
  }

  interface BarisMentah {
    baris: number;
    nip?: string;
    nama?: string;
    skor: { kompetensiId: number; kode: string; teks: string }[];
  }
  const barisMentah: BarisMentah[] = [];
  ws.eachRow((row, nomorBaris) => {
    if (nomorBaris === 1) return; // baris 1 = header
    const nama = selTeks(row.getCell(colNama));
    const nip = selTeks(row.getCell(colNip));
    if (!nip && !nama) return; // baris kosong, lewati

    const skor = kolomKompetensi
      .map((kk) => ({ kompetensiId: kk.kompetensiId, kode: kk.kode, teks: selTeks(row.getCell(kk.kolom)) }))
      .filter((s): s is { kompetensiId: number; kode: string; teks: string } => s.teks !== undefined);
    barisMentah.push({ baris: nomorBaris, nip, nama, skor });
  });

  if (barisMentah.length === 0) {
    throw new Error("Tidak ada baris data ditemukan (baris pertama dianggap header, isi datanya mulai baris ke-2)");
  }
  if (barisMentah.length > MAX_BARIS_IMPORT) {
    throw new Error(`Maksimal ${MAX_BARIS_IMPORT} baris data per file (file ini punya ${barisMentah.length} baris)`);
  }

  const nipPertamaMuncul = new Map<string, number>(); // nip -> nomor baris pertama kali muncul
  const nipDuplikatDalamFile = new Set<string>();
  for (const b of barisMentah) {
    if (!b.nip) continue;
    if (nipPertamaMuncul.has(b.nip)) nipDuplikatDalamFile.add(b.nip);
    else nipPertamaMuncul.set(b.nip, b.baris);
  }

  return barisMentah.map((b): BarisPreviewImportSjt => {
    const nip = b.nip ?? "";
    const nama = b.nama ?? "";

    if (!nip) {
      return { baris: b.baris, nip, nama, skorTampil: [], skor: [], status: "error", bisaDicentang: false, pesan: "NIP kosong" };
    }

    const kp = pesertaPerNip.get(nip);
    if (!kp) {
      return {
        baris: b.baris,
        nip,
        nama,
        skorTampil: [],
        skor: [],
        status: "error",
        bisaDicentang: false,
        pesan: "NIP tidak terdaftar pada Target Jabatan ini",
      };
    }

    const duplikatDalamFile = nipDuplikatDalamFile.has(nip);
    if (duplikatDalamFile && nipPertamaMuncul.get(nip) !== b.baris) {
      return {
        baris: b.baris,
        nip,
        nama: kp.peserta.nama,
        kegiatanPesertaId: kp.id,
        skorTampil: [],
        skor: [],
        status: "duplikat",
        bisaDicentang: false,
        pesan: `NIP sama seperti baris ${nipPertamaMuncul.get(nip)} — cuma salah satu yang bisa diimpor`,
      };
    }

    const skorInvalid: string[] = [];
    const skorValid: SkorSjtInput = [];
    const skorTampil: { kode: string; nilai: number }[] = [];
    for (const s of b.skor) {
      const angka = Number(s.teks);
      if (Number.isNaN(angka) || angka < 0 || angka > 5) {
        skorInvalid.push(`${s.kode} ("${s.teks}")`);
        continue;
      }
      skorValid.push({ kompetensiId: s.kompetensiId, skor: angka });
      skorTampil.push({ kode: s.kode, nilai: angka });
    }
    if (skorInvalid.length > 0) {
      return {
        baris: b.baris,
        nip,
        nama: kp.peserta.nama,
        kegiatanPesertaId: kp.id,
        skorTampil,
        skor: [],
        status: "error",
        bisaDicentang: false,
        pesan: `Skor tidak valid (harus angka 0-5): ${skorInvalid.join(", ")}`,
      };
    }
    if (skorValid.length === 0) {
      return {
        baris: b.baris,
        nip,
        nama: kp.peserta.nama,
        kegiatanPesertaId: kp.id,
        skorTampil,
        skor: [],
        status: "error",
        bisaDicentang: false,
        pesan: "Tidak ada skor yang diisi pada baris ini",
      };
    }

    return {
      baris: b.baris,
      nip,
      nama: kp.peserta.nama,
      kegiatanPesertaId: kp.id,
      skorTampil,
      skor: skorValid,
      status: duplikatDalamFile ? "duplikat" : "valid",
      bisaDicentang: true,
      pesan: duplikatDalamFile ? "NIP muncul lebih dari sekali dalam file ini — cuma baris ini yang dipakai" : undefined,
    };
  });
}

export interface HasilImportSkorSjtBanyak {
  berhasil: number;
  gagal: { baris: number; nip: string; pesan: string }[];
}

/**
 * Simpan baris-baris yang sudah dicentang admin di layar pratinjau — normalnya
 * UI cuma pernah mengirim baris berstatus "valid"/"duplikat" yang
 * bisaDicentang (baris "error" checkbox-nya nonaktif, lihat
 * previewImportSkorSjt). kegiatanPesertaId tetap diverifikasi ulang di sini
 * sbg jaring pengaman (mis. request dimodifikasi manual) — kalau ternyata
 * bukan milik Target Jabatan ini, baris itu digagalkan, bukan menyimpan ke
 * peserta yang salah. Tiap baris diproses independen (satu baris gagal
 * tidak menggagalkan baris lain) — lihat detail kegagalan di hasil.gagal.
 * Satu audit log ringkasan utk seluruh batch (bukan per baris, spt simpanSkorSjt
 * manual — supaya tidak spam log saat impor ratusan baris sekaligus).
 */
export async function importSkorSjtBanyak(
  kegiatanJabatanId: string,
  input: unknown,
  actorId: string,
): Promise<HasilImportSkorSjtBanyak> {
  const data = ImportSkorSjtBanyakSchema.parse(input);
  const kj = await db.kegiatanJabatan.findUniqueOrThrow({ where: { id: kegiatanJabatanId } });
  if (kj.status === "review" || kj.status === "final") {
    throw new Error(`Import skor SJT tidak dapat dilakukan karena status kegiatan sudah tahap ${kj.status}`);
  }

  const gagal: { baris: number; nip: string; pesan: string }[] = [];
  let berhasil = 0;

  for (const b of data.baris) {
    try {
      const kp = await db.kegiatanPeserta.findFirst({ where: { id: b.kegiatanPesertaId, kegiatanJabatanId } });
      if (!kp) throw new Error("Peserta tidak ditemukan pada Target Jabatan ini");
      await db.$transaction(opsUpsertSkorSjt(b.kegiatanPesertaId, b.skor, actorId));
      berhasil++;
    } catch (err) {
      gagal.push({ baris: b.baris, nip: b.nip, pesan: err instanceof Error ? err.message : "Gagal menyimpan baris ini" });
    }
  }

  await db.auditLog.create({
    data: {
      userId: actorId,
      aksi: "sjt.import_excel",
      entitas: "kegiatan_jabatan",
      entitasId: kegiatanJabatanId,
      detail: { totalDiproses: data.baris.length, berhasil, gagal: gagal.length },
    },
  });

  return { berhasil, gagal };
}
