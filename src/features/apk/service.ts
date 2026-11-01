import ExcelJS from "exceljs";
import { db } from "@/server/db";
import { ImportSkorApkBanyakSchema, SkorApkSchema, type SkorApkInput } from "@/features/apk/schema";
import { daftarPesertaKegiatan } from "@/features/peserta/queries";
import { kompetensiTerpilihJabatan } from "@/features/kegiatan-jabatan/queries";
import { skorApkKegiatan, METODE_APK } from "@/features/apk/queries";

function opsUpsertSkorApk(kegiatanPesertaId: string, data: SkorApkInput, actorId: string) {
  return data.map((d) =>
    db.penilaian.upsert({
      where: {
        kegiatanPesertaId_metodeId_kompetensiId: {
          kegiatanPesertaId,
          metodeId: METODE_APK,
          kompetensiId: d.kompetensiId,
        },
      },
      update: { skor: d.skor, dinilaiOlehId: actorId, status: "submitted", submittedAt: new Date() },
      create: {
        kegiatanPesertaId,
        metodeId: METODE_APK,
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
 * Simpan skor Asesmen Prediksi Kompetensi (APK) — transkripsi langsung oleh admin.
 */
export async function simpanSkorApk(kegiatanPesertaId: string, input: unknown, actorId: string) {
  const data = SkorApkSchema.parse(input);
  const kp = await db.kegiatanPeserta.findUniqueOrThrow({
    where: { id: kegiatanPesertaId },
    include: { kegiatanJabatan: true },
  });

  if (kp.kegiatanJabatan.status === "review" || kp.kegiatanJabatan.status === "final") {
    throw new Error(`Skor APK tidak dapat diubah karena status kegiatan sudah tahap ${kp.kegiatanJabatan.status}`);
  }

  await db.$transaction(opsUpsertSkorApk(kegiatanPesertaId, data, actorId));

  await db.auditLog.create({
    data: {
      userId: actorId,
      aksi: "apk.simpan",
      entitas: "kegiatan_peserta",
      entitasId: kegiatanPesertaId,
      detail: { jumlahKompetensi: data.length },
    },
  });
}

// ===== Import massal APK via Excel =====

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
 * Template Excel khusus Input Asesmen Prediksi Kompetensi untuk Target Jabatan ini.
 */
export async function templateImportSkorApkBuffer(kegiatanJabatanId: string): Promise<Buffer> {
  const [peserta, kompetensi, skorMap] = await Promise.all([
    daftarPesertaKegiatan(kegiatanJabatanId),
    kompetensiTerpilihJabatan(kegiatanJabatanId),
    skorApkKegiatan(kegiatanJabatanId),
  ]);

  const wb = new ExcelJS.Workbook();
  wb.creator = "Penilaian Kompetensi";
  wb.created = new Date();
  const ws = wb.addWorksheet("Input APK");

  ws.addRow(["NIP", "Nama", ...kompetensi.map((k) => k.kode)]).font = { bold: true };
  ws.getColumn(1).numFmt = "@";
  ws.columns.forEach((col) => {
    col.width = 20;
  });

  for (const kp of peserta) {
    const skorPeserta = skorMap.get(kp.id) ?? {};
    ws.addRow([kp.peserta.nip, kp.peserta.nama, ...kompetensi.map((k) => skorPeserta[k.id] ?? null)]);
  }

  return Buffer.from(await wb.xlsx.writeBuffer());
}

export type StatusBarisImportApk = "valid" | "duplikat" | "error";

export interface BarisPreviewImportApk {
  baris: number;
  nip: string;
  nama: string;
  kegiatanPesertaId?: string;
  skorTampil: { kode: string; nilai: number }[];
  skor: SkorApkInput;
  status: StatusBarisImportApk;
  bisaDicentang: boolean;
  pesan?: string;
}

/**
 * Baca file Excel Input APK yang diunggah dan validasi tiap baris untuk pratinjau.
 */
export async function previewImportSkorApk(kegiatanJabatanId: string, buffer: Buffer): Promise<BarisPreviewImportApk[]> {
  await db.kegiatanJabatan.findUniqueOrThrow({ where: { id: kegiatanJabatanId } });

  const [peserta, kompetensi] = await Promise.all([
    daftarPesertaKegiatan(kegiatanJabatanId),
    kompetensiTerpilihJabatan(kegiatanJabatanId),
  ]);
  const pesertaPerNip = new Map(peserta.map((kp) => [kp.peserta.nip, kp]));
  const kompetensiPerKode = new Map(kompetensi.map((k) => [k.kode, k]));

  const wb = new ExcelJS.Workbook();
  // @ts-expect-error - konflik @types/node ganda milik exceljs, bukan bug nyata
  await wb.xlsx.load(buffer);
  const ws = wb.worksheets[0];
  if (!ws) throw new Error("File Excel tidak punya sheet apa pun");

  const kolomKompetensi: { kolom: number; kompetensiId: number; kode: string }[] = [];
  ws.getRow(1).eachCell((cell, kolomKe) => {
    if (kolomKe <= 2) return;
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
    if (nomorBaris === 1) return;
    const nip = selTeks(row.getCell(1));
    const nama = selTeks(row.getCell(2));
    if (!nip && !nama) return;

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

  const nipPertamaMuncul = new Map<string, number>();
  const nipDuplikatDalamFile = new Set<string>();
  for (const b of barisMentah) {
    if (!b.nip) continue;
    if (nipPertamaMuncul.has(b.nip)) nipDuplikatDalamFile.add(b.nip);
    else nipPertamaMuncul.set(b.nip, b.baris);
  }

  return barisMentah.map((b): BarisPreviewImportApk => {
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
        nama,
        kegiatanPesertaId: kp.id,
        skorTampil: [],
        skor: [],
        status: "duplikat",
        bisaDicentang: false,
        pesan: "NIP muncul lebih dari sekali dalam file ini — baris pertama yang dipakai",
      };
    }

    const skorAngka: { kompetensiId: number; kode: string; nilai: number }[] = [];
    const errorSkor: string[] = [];

    for (const s of b.skor) {
      const parsed = Number(s.teks.replace(",", "."));
      if (Number.isNaN(parsed)) {
        errorSkor.push(`${s.kode}: "${s.teks}" bukan angka`);
        continue;
      }
      if (parsed < 0 || parsed > 5) {
        errorSkor.push(`${s.kode}: "${s.teks}" di luar rentang 0–5`);
        continue;
      }
      skorAngka.push({ kompetensiId: s.kompetensiId, kode: s.kode, nilai: parsed });
    }

    if (errorSkor.length > 0) {
      return {
        baris: b.baris,
        nip,
        nama,
        kegiatanPesertaId: kp.id,
        skorTampil: skorAngka.map((s) => ({ kode: s.kode, nilai: s.nilai })),
        skor: [],
        status: "error",
        bisaDicentang: false,
        pesan: errorSkor.join("; "),
      };
    }

    return {
      baris: b.baris,
      nip,
      nama,
      kegiatanPesertaId: kp.id,
      skorTampil: skorAngka.map((s) => ({ kode: s.kode, nilai: s.nilai })),
      skor: skorAngka.map((s) => ({ kompetensiId: s.kompetensiId, skor: s.nilai })),
      status: duplikatDalamFile ? "duplikat" : "valid",
      bisaDicentang: true,
      pesan: duplikatDalamFile ? "NIP muncul lebih dari sekali dalam file ini — cuma baris ini yang dipakai" : undefined,
    };
  });
}

export interface HasilImportSkorApkBanyak {
  berhasil: number;
  gagal: { baris: number; nip: string; pesan: string }[];
}

/**
 * Simpan skor APK banyak peserta sekaligus dari file Excel ke database.
 */
export async function importSkorApkBanyak(
  kegiatanJabatanId: string,
  input: unknown,
  actorId: string,
): Promise<HasilImportSkorApkBanyak> {
  const data = ImportSkorApkBanyakSchema.parse(input);
  const kj = await db.kegiatanJabatan.findUniqueOrThrow({ where: { id: kegiatanJabatanId } });
  if (kj.status === "review" || kj.status === "final") {
    throw new Error(`Import skor APK tidak dapat dilakukan karena status kegiatan sudah tahap ${kj.status}`);
  }

  const gagal: { baris: number; nip: string; pesan: string }[] = [];
  let berhasil = 0;

  for (const b of data.baris) {
    try {
      const kp = await db.kegiatanPeserta.findFirst({ where: { id: b.kegiatanPesertaId, kegiatanJabatanId } });
      if (!kp) throw new Error("Peserta tidak ditemukan pada Target Jabatan ini");
      await db.$transaction(opsUpsertSkorApk(b.kegiatanPesertaId, b.skor, actorId));
      berhasil++;
    } catch (err) {
      gagal.push({ baris: b.baris, nip: b.nip, pesan: err instanceof Error ? err.message : "Gagal menyimpan baris ini" });
    }
  }

  await db.auditLog.create({
    data: {
      userId: actorId,
      aksi: "apk.import_excel",
      entitas: "kegiatan_jabatan",
      entitasId: kegiatanJabatanId,
      detail: { totalDiproses: data.baris.length, berhasil, gagal: gagal.length },
    },
  });

  return { berhasil, gagal };
}

