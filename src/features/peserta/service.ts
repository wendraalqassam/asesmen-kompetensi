import ExcelJS from "exceljs";
import { db } from "@/server/db";
import { minio, BUCKET, objectKey } from "@/server/minio";
import type { StatusKegiatan } from "@/generated/prisma/client";
import { ImportPesertaBanyakSchema, TambahPesertaSchema, type TambahPesertaInput } from "@/features/peserta/schema";

const MIME_PDF = "application/pdf";
const MAX_UKURAN_PDF = 100 * 1024 * 1024; // 100 MB (diselaraskan dengan Nginx & Cloudflare)

export type JenisDokumenPeserta = "drh" | "saci";

export interface InputDokumenPeserta {
  drhBuffer?: Buffer;
  saciBuffer?: Buffer;
}

/**
 * Bersihkan karakter ilegal pada nama file tanpa menghilangkan spasi antar kata,
 * sehingga format akhir persis "DRH_Jabatan Target_Nama Peserta.pdf" dan "SACI_Jabatan Target_Nama Peserta.pdf".
 */
function bersihkanBagianNamaFile(teks: string): string {
  return teks
    .replace(/[\\/:*?"<>|\r\n\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function buatNamaFileDokumenPeserta(
  jenis: JenisDokumenPeserta,
  jabatanTarget: string | null | undefined,
  namaPeserta: string,
  fallbackNamaJabatan?: string | null,
): string {
  const prefix = jenis === "drh" ? "DRH" : "SACI";
  const jabatan = bersihkanBagianNamaFile(
    jabatanTarget?.trim() || fallbackNamaJabatan?.trim() || "Jabatan Target",
  );
  const nama = bersihkanBagianNamaFile(namaPeserta.trim() || "Peserta");
  return `${prefix}_${jabatan}_${nama}.pdf`;
}

function validasiBufferPdf(buffer: Buffer, label: string) {
  if (buffer.length === 0) {
    throw new Error(`File dokumen ${label} kosong`);
  }
  if (buffer.length > MAX_UKURAN_PDF) {
    throw new Error(`Ukuran file dokumen ${label} melebihi batas maksimal 20 MB`);
  }
  const header = buffer.subarray(0, 1024).toString("latin1");
  if (!header.includes("%PDF-")) {
    throw new Error(`Dokumen ${label} wajib berformat PDF (.pdf)`);
  }
}

async function unggahPdfPesertaKeMinio(
  nip: string,
  jenis: JenisDokumenPeserta,
  buffer: Buffer,
  jabatanTarget: string | null | undefined,
  namaPeserta: string,
  fallbackNamaJabatan?: string | null,
) {
  const label = jenis.toUpperCase();
  validasiBufferPdf(buffer, label);
  const namaFile = buatNamaFileDokumenPeserta(jenis, jabatanTarget, namaPeserta, fallbackNamaJabatan);
  const namaAmanKey = namaFile.replace(/[^a-zA-Z0-9._-]+/g, "_");
  const key = objectKey("dokumenPeserta", `${nip}/${Date.now()}_${namaAmanKey}`);
  await minio.putObject(BUCKET, key, buffer, buffer.length, { "Content-Type": MIME_PDF });
  return { objectKey: key, namaFile };
}

/**
 * Penambahan / perubahan peserta masih diizinkan untuk Admin & Super Admin
 * selama kegiatan berstatus draft, persiapan, maupun berlangsung.
 * Dikunci begitu kegiatan ditutup ke tahap Review atau Final.
 */
function pesertaTerkunci(status: StatusKegiatan): boolean {
  return status === "review" || status === "final";
}

/**
 * Daftarkan peserta ke satu Target Jabatan. Peserta (master, per NIP) dibuat
 * atau dipakai ulang bila NIP sudah pernah terdaftar di Target Jabatan lain.
 * Level kompetensi peserta ini otomatis ikut Target Jabatan yang dipilih
 * (docs/KONSEP-APLIKASI.md bab 1.6) — tidak diinput ulang per peserta. Beda
 * dgn `data.jabatanTarget` (freetext identitas peserta, mis. "Asesor SDM
 * Aparatur Ahli Madya") yang cuma catatan personal, tidak berelasi ke entitas
 * Target Jabatan (KegiatanJabatan) sama sekali. Satu transaksi + audit log.
 */
export async function tambahPesertaKeKegiatan(
  kegiatanJabatanId: string,
  input: unknown,
  actorId: string | null,
  dokumen?: InputDokumenPeserta,
) {
  const data = TambahPesertaSchema.parse(input);
  const jabatan = await db.kegiatanJabatan.findUniqueOrThrow({ where: { id: kegiatanJabatanId } });
  if (pesertaTerkunci(jabatan.status)) {
    throw new Error(`Peserta tidak dapat ditambahkan karena status kegiatan sudah tahap ${jabatan.status}`);
  }

  let drhUploaded: { objectKey: string; namaFile: string } | undefined;
  let saciUploaded: { objectKey: string; namaFile: string } | undefined;

  if (dokumen?.drhBuffer) {
    drhUploaded = await unggahPdfPesertaKeMinio(
      data.nip,
      "drh",
      dokumen.drhBuffer,
      data.jabatanTarget,
      data.nama,
      jabatan.namaJabatan,
    );
  }
  if (dokumen?.saciBuffer) {
    saciUploaded = await unggahPdfPesertaKeMinio(
      data.nip,
      "saci",
      dokumen.saciBuffer,
      data.jabatanTarget,
      data.nama,
      jabatan.namaJabatan,
    );
  }

  return db.$transaction(async (tx) => {
    const pesertaLama = await tx.peserta.findUnique({ where: { nip: data.nip } });

    const drhNamaTerbaru = drhUploaded
      ? drhUploaded.namaFile
      : pesertaLama?.drhObjectKey
        ? buatNamaFileDokumenPeserta("drh", data.jabatanTarget, data.nama, jabatan.namaJabatan)
        : undefined;

    const saciNamaTerbaru = saciUploaded
      ? saciUploaded.namaFile
      : pesertaLama?.saciObjectKey
        ? buatNamaFileDokumenPeserta("saci", data.jabatanTarget, data.nama, jabatan.namaJabatan)
        : undefined;

    const peserta = await tx.peserta.upsert({
      where: { nip: data.nip },
      update: {
        nama: data.nama,
        jabatanSaatIni: data.jabatanSaatIni,
        jabatanTarget: data.jabatanTarget,
        unitKerja: data.unitKerja,
        pangkatGolongan: data.pangkatGolongan,
        pendidikanTerakhir: data.pendidikanTerakhir,
        jenisKelamin: data.jenisKelamin,
        unitOrganisasiInduk: data.unitOrganisasiInduk,
        ...(drhUploaded ? { drhObjectKey: drhUploaded.objectKey, drhNamaFile: drhUploaded.namaFile } : drhNamaTerbaru ? { drhNamaFile: drhNamaTerbaru } : {}),
        ...(saciUploaded ? { saciObjectKey: saciUploaded.objectKey, saciNamaFile: saciUploaded.namaFile } : saciNamaTerbaru ? { saciNamaFile: saciNamaTerbaru } : {}),
      },
      create: {
        nip: data.nip,
        nama: data.nama,
        jabatanSaatIni: data.jabatanSaatIni,
        jabatanTarget: data.jabatanTarget,
        unitKerja: data.unitKerja,
        pangkatGolongan: data.pangkatGolongan,
        pendidikanTerakhir: data.pendidikanTerakhir,
        jenisKelamin: data.jenisKelamin,
        unitOrganisasiInduk: data.unitOrganisasiInduk,
        ...(drhUploaded ? { drhObjectKey: drhUploaded.objectKey, drhNamaFile: drhUploaded.namaFile } : {}),
        ...(saciUploaded ? { saciObjectKey: saciUploaded.objectKey, saciNamaFile: saciUploaded.namaFile } : {}),
      },
    });

    const sudahTerdaftar = await tx.kegiatanPeserta.findUnique({
      where: { kegiatanJabatanId_pesertaId: { kegiatanJabatanId, pesertaId: peserta.id } },
    });
    if (sudahTerdaftar) {
      throw new Error("Peserta dengan NIP ini sudah terdaftar pada Target Jabatan ini");
    }

    const jumlahSaatIni = await tx.kegiatanPeserta.count({ where: { kegiatanJabatanId } });

    const kegiatanPeserta = await tx.kegiatanPeserta.create({
      data: {
        kegiatanJabatanId,
        pesertaId: peserta.id,
        noUrut: jumlahSaatIni + 1,
      },
    });

    await tx.auditLog.create({
      data: {
        userId: actorId,
        aksi: "peserta.tambah",
        entitas: "kegiatan_peserta",
        entitasId: kegiatanPeserta.id,
        detail: {
          kegiatanJabatanId,
          nip: data.nip,
          ...(drhUploaded ? { drhNamaFile: drhUploaded.namaFile } : {}),
          ...(saciUploaded ? { saciNamaFile: saciUploaded.namaFile } : {}),
        },
      },
    });

    return kegiatanPeserta;
  });
}

/**
 * Ubah data master Peserta (per NIP) — karena satu Peserta bisa terdaftar di
 * lebih dari satu Target Jabatan (docs/KONSEP-APLIKASI.md bab 1.6), perubahan
 * di sini otomatis kelihatan di semua Target Jabatan yang memakainya. NIP
 * boleh dikoreksi di sini juga; ditolak kalau bentrok dgn NIP peserta lain.
 * Dikunci sejak status Target Jabatan tempat tombol Edit ini diklik naik ke
 * "review" / "final".
 */
export async function ubahPeserta(
  kegiatanJabatanId: string,
  pesertaId: string,
  input: unknown,
  actorId: string | null,
  dokumen?: InputDokumenPeserta,
) {
  const jabatan = await db.kegiatanJabatan.findUniqueOrThrow({ where: { id: kegiatanJabatanId } });
  if (pesertaTerkunci(jabatan.status)) {
    throw new Error(`Peserta tidak bisa diubah lagi karena Target Jabatan ini sudah tahap ${jabatan.status}`);
  }

  const data = TambahPesertaSchema.parse(input);
  const pesertaLama = await db.peserta.findUniqueOrThrow({ where: { id: pesertaId } });

  const bentrok = await db.peserta.findUnique({ where: { nip: data.nip } });
  if (bentrok && bentrok.id !== pesertaId) {
    throw new Error(`NIP "${data.nip}" sudah dipakai peserta lain`);
  }

  let drhUploaded: { objectKey: string; namaFile: string } | undefined;
  let saciUploaded: { objectKey: string; namaFile: string } | undefined;

  if (dokumen?.drhBuffer) {
    drhUploaded = await unggahPdfPesertaKeMinio(
      data.nip,
      "drh",
      dokumen.drhBuffer,
      data.jabatanTarget,
      data.nama,
      jabatan.namaJabatan,
    );
  }
  if (dokumen?.saciBuffer) {
    saciUploaded = await unggahPdfPesertaKeMinio(
      data.nip,
      "saci",
      dokumen.saciBuffer,
      data.jabatanTarget,
      data.nama,
      jabatan.namaJabatan,
    );
  }

  const drhNamaTerbaru = drhUploaded
    ? drhUploaded.namaFile
    : pesertaLama.drhObjectKey
      ? buatNamaFileDokumenPeserta("drh", data.jabatanTarget, data.nama, jabatan.namaJabatan)
      : undefined;

  const saciNamaTerbaru = saciUploaded
    ? saciUploaded.namaFile
    : pesertaLama.saciObjectKey
      ? buatNamaFileDokumenPeserta("saci", data.jabatanTarget, data.nama, jabatan.namaJabatan)
      : undefined;

  const peserta = await db.peserta.update({
    where: { id: pesertaId },
    data: {
      nip: data.nip,
      nama: data.nama,
      jabatanSaatIni: data.jabatanSaatIni,
      jabatanTarget: data.jabatanTarget,
      unitKerja: data.unitKerja,
      pangkatGolongan: data.pangkatGolongan,
      pendidikanTerakhir: data.pendidikanTerakhir,
      jenisKelamin: data.jenisKelamin,
      unitOrganisasiInduk: data.unitOrganisasiInduk,
      ...(drhUploaded ? { drhObjectKey: drhUploaded.objectKey, drhNamaFile: drhUploaded.namaFile } : drhNamaTerbaru ? { drhNamaFile: drhNamaTerbaru } : {}),
      ...(saciUploaded ? { saciObjectKey: saciUploaded.objectKey, saciNamaFile: saciUploaded.namaFile } : saciNamaTerbaru ? { saciNamaFile: saciNamaTerbaru } : {}),
    },
  });

  await db.auditLog.create({
    data: {
      userId: actorId,
      aksi: "peserta.ubah",
      entitas: "peserta",
      entitasId: pesertaId,
      detail: {
        ...data,
        ...(drhUploaded ? { drhNamaFile: drhUploaded.namaFile } : {}),
        ...(saciUploaded ? { saciNamaFile: saciUploaded.namaFile } : {}),
      },
    },
  });

  return peserta;
}

/**
 * Unggah atau perbarui dokumen DRH dan/atau SACI peserta setelah peserta terdaftar.
 * Nama dokumen diubah otomatis menjadi:
 * - DRH_Jabatan Target_Nama Peserta.pdf
 * - SACI_Jabatan Target_Nama Peserta.pdf
 */
export async function uploadDokumenPeserta(
  kegiatanJabatanId: string,
  pesertaId: string,
  dokumen: InputDokumenPeserta,
  actorId: string | null,
) {
  if (!dokumen.drhBuffer && !dokumen.saciBuffer) {
    throw new Error("Pilih minimal satu file dokumen PDF (DRH atau SACI) untuk diunggah");
  }

  const [jabatan, peserta] = await Promise.all([
    db.kegiatanJabatan.findUniqueOrThrow({ where: { id: kegiatanJabatanId } }),
    db.peserta.findUniqueOrThrow({ where: { id: pesertaId } }),
  ]);

  if (pesertaTerkunci(jabatan.status)) {
    throw new Error(`Dokumen peserta tidak bisa diubah lagi karena Target Jabatan ini sudah tahap ${jabatan.status}`);
  }

  let drhUploaded: { objectKey: string; namaFile: string } | undefined;
  let saciUploaded: { objectKey: string; namaFile: string } | undefined;

  if (dokumen.drhBuffer) {
    drhUploaded = await unggahPdfPesertaKeMinio(
      peserta.nip,
      "drh",
      dokumen.drhBuffer,
      peserta.jabatanTarget,
      peserta.nama,
      jabatan.namaJabatan,
    );
  }
  if (dokumen.saciBuffer) {
    saciUploaded = await unggahPdfPesertaKeMinio(
      peserta.nip,
      "saci",
      dokumen.saciBuffer,
      peserta.jabatanTarget,
      peserta.nama,
      jabatan.namaJabatan,
    );
  }

  const updated = await db.peserta.update({
    where: { id: pesertaId },
    data: {
      ...(drhUploaded ? { drhObjectKey: drhUploaded.objectKey, drhNamaFile: drhUploaded.namaFile } : {}),
      ...(saciUploaded ? { saciObjectKey: saciUploaded.objectKey, saciNamaFile: saciUploaded.namaFile } : {}),
    },
  });

  await db.auditLog.create({
    data: {
      userId: actorId,
      aksi: "peserta.upload_dokumen",
      entitas: "peserta",
      entitasId: pesertaId,
      detail: {
        kegiatanJabatanId,
        nip: peserta.nip,
        nama: peserta.nama,
        ...(drhUploaded ? { drhNamaFile: drhUploaded.namaFile } : {}),
        ...(saciUploaded ? { saciNamaFile: saciUploaded.namaFile } : {}),
      },
    },
  });

  return updated;
}

/**
 * Ambil isi dokumen DRH atau SACI peserta dari MinIO sebagai Buffer untuk
 * ditampilkan langsung di tab browser baru (inline PDF view).
 */
export async function ambilDokumenPeserta(
  pesertaId: string,
  jenis: JenisDokumenPeserta,
  kegiatanJabatanId?: string | null,
) {
  const peserta = await db.peserta.findUnique({
    where: { id: pesertaId },
    include: {
      kegiatan: {
        where: kegiatanJabatanId ? { kegiatanJabatanId } : undefined,
        include: { kegiatanJabatan: { select: { namaJabatan: true } } },
        take: 1,
      },
    },
  });
  if (!peserta) {
    throw new Error("Data peserta tidak ditemukan");
  }

  const key = jenis === "drh" ? peserta.drhObjectKey : peserta.saciObjectKey;
  if (!key) {
    throw new Error(`Dokumen ${jenis.toUpperCase()} untuk peserta ini belum diunggah`);
  }

  const stream = await minio.getObject(BUCKET, key);
  const potongan: Buffer[] = [];
  for await (const potong of stream) potongan.push(potong as Buffer);
  const buffer = Buffer.concat(potongan);

  const fallbackJabatan = peserta.kegiatan[0]?.kegiatanJabatan.namaJabatan;
  const namaFile = buatNamaFileDokumenPeserta(jenis, peserta.jabatanTarget, peserta.nama, fallbackJabatan);

  return {
    buffer,
    mime: MIME_PDF,
    namaFile,
  };
}

/**
 * Lepas peserta dari SATU Target Jabatan (bukan hapus data masternya —
 * peserta bisa saja masih terdaftar di Target Jabatan lain). Plotting &
 * penilaian yang sudah diinput utk peserta ini di Target Jabatan tsb ikut
 * terhapus (cascade) — makanya wajib dikonfirmasi tegas di UI. Dikunci sejak
 * status Target Jabatan naik ke "berlangsung" (sama spt pengaturan lain) —
 * jauh sebelum titik itu pun sudah ditolak kalau ternyata sudah difinalisasi
 * (snapshot hasil_peserta tidak boleh kehilangan barisnya begitu saja, lihat
 * bab 3.2), meski secara alur itu semestinya sudah tercegat oleh kunci di atas.
 */
export async function hapusPesertaDariJabatan(kegiatanPesertaId: string, actorId: string | null) {
  const kp = await db.kegiatanPeserta.findUniqueOrThrow({
    where: { id: kegiatanPesertaId },
    include: { peserta: true, hasil: true, kegiatanJabatan: true },
  });
  if (pesertaTerkunci(kp.kegiatanJabatan.status)) {
    throw new Error(`Peserta tidak bisa dihapus lagi karena Target Jabatan ini sudah tahap ${kp.kegiatanJabatan.status}`);
  }
  if (kp.hasil) {
    throw new Error("Peserta ini sudah difinalisasi — tidak bisa dihapus dari Target Jabatan ini");
  }

  await db.kegiatanPeserta.delete({ where: { id: kegiatanPesertaId } });

  await db.auditLog.create({
    data: {
      userId: actorId,
      aksi: "peserta.hapus_dari_jabatan",
      entitas: "kegiatan_peserta",
      entitasId: kegiatanPesertaId,
      detail: { kegiatanJabatanId: kp.kegiatanJabatanId, nip: kp.peserta.nip, nama: kp.peserta.nama },
    },
  });
}

// ===== Import massal via Excel =====

const KOLOM_TEMPLATE = [
  "Nama Peserta",
  "NIP",
  "Jabatan Saat Ini",
  "Jabatan Target",
  "Pangkat/Golongan",
  "Pendidikan Terakhir",
  "Jenis Kelamin",
  "Unit Kerja/Satuan Kerja",
  "Unit Organisasi Induk",
] as const;

const MAX_BARIS_IMPORT = 1000;

export type StatusBarisImport = "valid" | "duplikat" | "error";

export interface BarisPreviewImport extends TambahPesertaInput {
  baris: number;
  status: StatusBarisImport;
  /** false = tidak bisa dicentang sama sekali (error, sudah terdaftar, atau salah satu dari NIP kembar dalam file). */
  bisaDicentang: boolean;
  pesan?: string;
}

/** Bikin file Excel kosong (header + 1 baris contoh) sesuai format yang dibaca previewImportPeserta. */
export async function templateImportPesertaBuffer() {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Penilaian Kompetensi";
  wb.created = new Date();
  const ws = wb.addWorksheet("Import Peserta");

  ws.addRow([...KOLOM_TEMPLATE]).font = { bold: true };
  ws.getColumn(2).numFmt = "@"; // paksa kolom NIP (kolom ke-2) jadi format Teks — cegah presisi 18 digit rusak jadi angka
  ws.columns.forEach((col) => {
    col.width = 24;
  });
  ws.addRow([
    "Contoh Nama Asesi",
    "198101122002122002",
    "Pustakawan Ahli Madya",
    "Asesor SDM Aparatur Ahli Madya",
    "Pembina Tk. I / (IV/b)",
    "S2 Ilmu Perpustakaan dan Informasi",
    "Perempuan",
    "UPA Perpustakaan",
    "Universitas Jenderal Sudirman Purwokerto",
  ]);

  return Buffer.from(await wb.xlsx.writeBuffer());
}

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

function selJenisKelamin(cell: ExcelJS.Cell): { nilai?: "laki_laki" | "perempuan"; error?: string } {
  const teks = selTeks(cell);
  if (!teks) return {};
  const normal = teks.toLowerCase().replace(/[\s-]/g, "");
  if (["l", "laki", "lakilaki", "pria"].includes(normal)) return { nilai: "laki_laki" };
  if (["p", "perempuan", "wanita"].includes(normal)) return { nilai: "perempuan" };
  return { error: `Jenis Kelamin "${teks}" tidak dikenali — isi "Laki-laki" atau "Perempuan"` };
}

/**
 * Baca file Excel yang diunggah, validasi tiap baris, dan tandai baris yang
 * "sama" dgn data yang sudah ada — TIDAK menyimpan apa pun ke database, cuma
 * pratinjau. Duplikat dianggap: (a) NIP muncul lebih dari sekali dalam file
 * yang sama — cuma kemunculan PERTAMA yang boleh dicentang (bisaDicentang),
 * sisanya ditandai tapi tidak bisa dipilih; atau (b) NIP sudah terdaftar pada
 * Target Jabatan ini — sama sekali tidak bisa dicentang dari sini (harus
 * dilepas dulu dari pendaftaran lamanya kalau memang mau diperbarui).
 */
export async function previewImportPeserta(kegiatanJabatanId: string, buffer: Buffer): Promise<BarisPreviewImport[]> {
  await db.kegiatanJabatan.findUniqueOrThrow({ where: { id: kegiatanJabatanId } });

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

  interface BarisMentah {
    baris: number;
    nip?: string;
    nama?: string;
    jabatanSaatIni?: string;
    jabatanTarget?: string;
    pangkatGolongan?: string;
    pendidikanTerakhir?: string;
    jenisKelamin?: "laki_laki" | "perempuan";
    jkError?: string;
    unitKerja?: string;
    unitOrganisasiInduk?: string;
  }

  // Deteksi urutan kolom Nama Peserta dan NIP pada baris header (default: 1=Nama Peserta, 2=NIP; tetap kompatibel dgn file lama 1=NIP, 2=Nama)
  const header1 = (selTeks(ws.getRow(1).getCell(1)) ?? "").toLowerCase();
  const nipDiKolom1 = header1 === "nip";
  const colNama = nipDiKolom1 ? 2 : 1;
  const colNip = nipDiKolom1 ? 1 : 2;

  const barisMentah: BarisMentah[] = [];
  ws.eachRow((row, nomorBaris) => {
    if (nomorBaris === 1) return; // baris 1 = header
    const nama = selTeks(row.getCell(colNama));
    const nip = selTeks(row.getCell(colNip));
    if (!nip && !nama) return; // baris kosong, lewati

    const jk = selJenisKelamin(row.getCell(7));
    barisMentah.push({
      baris: nomorBaris,
      nip,
      nama,
      jabatanSaatIni: selTeks(row.getCell(3)),
      jabatanTarget: selTeks(row.getCell(4)),
      pangkatGolongan: selTeks(row.getCell(5)),
      pendidikanTerakhir: selTeks(row.getCell(6)),
      jenisKelamin: jk.nilai,
      jkError: jk.error,
      unitKerja: selTeks(row.getCell(8)),
      unitOrganisasiInduk: selTeks(row.getCell(9)),
    });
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

  const nipUntukDicek = [...nipPertamaMuncul.keys()];
  const sudahTerdaftar =
    nipUntukDicek.length > 0
      ? await db.kegiatanPeserta.findMany({
          where: { kegiatanJabatanId, peserta: { nip: { in: nipUntukDicek } } },
          select: { peserta: { select: { nip: true } } },
        })
      : [];
  const nipSudahTerdaftar = new Set(sudahTerdaftar.map((kp) => kp.peserta.nip));

  return barisMentah.map((b): BarisPreviewImport => {
    const data = {
      nip: b.nip ?? "",
      nama: b.nama ?? "",
      jabatanSaatIni: b.jabatanSaatIni,
      jabatanTarget: b.jabatanTarget,
      pangkatGolongan: b.pangkatGolongan,
      pendidikanTerakhir: b.pendidikanTerakhir,
      jenisKelamin: b.jenisKelamin,
      unitKerja: b.unitKerja,
      unitOrganisasiInduk: b.unitOrganisasiInduk,
    };

    if (b.jkError) {
      return { baris: b.baris, ...data, status: "error", bisaDicentang: false, pesan: b.jkError };
    }
    const hasil = TambahPesertaSchema.safeParse(data);
    if (!hasil.success) {
      return {
        baris: b.baris,
        ...data,
        status: "error",
        bisaDicentang: false,
        pesan: hasil.error.issues[0]?.message ?? "Data tidak valid",
      };
    }
    if (nipDuplikatDalamFile.has(hasil.data.nip)) {
      const barisPertama = nipPertamaMuncul.get(hasil.data.nip);
      const iniYangPertama = barisPertama === b.baris;
      return {
        baris: b.baris,
        ...hasil.data,
        status: "duplikat",
        bisaDicentang: iniYangPertama,
        pesan: iniYangPertama
          ? "NIP muncul lebih dari sekali dalam file ini — cuma baris ini yang bisa diimpor"
          : `NIP sama seperti baris ${barisPertama} — cuma salah satu yang bisa diimpor`,
      };
    }
    if (nipSudahTerdaftar.has(hasil.data.nip)) {
      return {
        baris: b.baris,
        ...hasil.data,
        status: "duplikat",
        bisaDicentang: false,
        pesan: "NIP sudah terdaftar pada Target Jabatan ini — tidak bisa diimpor lagi dari sini",
      };
    }
    return { baris: b.baris, ...hasil.data, status: "valid", bisaDicentang: true };
  });
}

export interface HasilImportBanyak {
  berhasil: number;
  gagal: { baris: number; nip: string; pesan: string }[];
}

/**
 * Simpan baris-baris yang sudah dicentang admin di layar pratinjau — normalnya
 * UI cuma pernah mengirim baris berstatus "valid" (baris "duplikat"/"error"
 * checkbox-nya nonaktif, lihat previewImportPeserta). Baris tetap diperiksa
 * ulang di sini sbg jaring pengaman: kalau NIP-nya ternyata sudah terdaftar
 * pada Target Jabatan ini (mis. race condition, atau request dimodifikasi
 * manual), TIDAK dibuat baris kedua — cukup memperbarui data master peserta
 * itu (nama, jabatan, dst.) dari file. Tiap baris diproses independen (satu
 * baris gagal tidak menggagalkan baris lain) — lihat detail kegagalan di
 * hasil.gagal.
 */
export async function importPesertaBanyak(
  kegiatanJabatanId: string,
  input: unknown,
  actorId: string | null,
): Promise<HasilImportBanyak> {
  const data = ImportPesertaBanyakSchema.parse(input);
  const jabatan = await db.kegiatanJabatan.findUniqueOrThrow({ where: { id: kegiatanJabatanId } });
  if (pesertaTerkunci(jabatan.status)) {
    throw new Error(`Import peserta tidak dapat dilakukan karena status kegiatan sudah tahap ${jabatan.status}`);
  }

  const gagal: { baris: number; nip: string; pesan: string }[] = [];
  let berhasil = 0;

  for (const b of data.baris) {
    try {
      await db.$transaction(async (tx) => {
        const peserta = await tx.peserta.upsert({
          where: { nip: b.nip },
          update: {
            nama: b.nama,
            jabatanSaatIni: b.jabatanSaatIni,
            jabatanTarget: b.jabatanTarget,
            unitKerja: b.unitKerja,
            pangkatGolongan: b.pangkatGolongan,
            pendidikanTerakhir: b.pendidikanTerakhir,
            jenisKelamin: b.jenisKelamin,
            unitOrganisasiInduk: b.unitOrganisasiInduk,
          },
          create: {
            nip: b.nip,
            nama: b.nama,
            jabatanSaatIni: b.jabatanSaatIni,
            jabatanTarget: b.jabatanTarget,
            unitKerja: b.unitKerja,
            pangkatGolongan: b.pangkatGolongan,
            pendidikanTerakhir: b.pendidikanTerakhir,
            jenisKelamin: b.jenisKelamin,
            unitOrganisasiInduk: b.unitOrganisasiInduk,
          },
        });

        const sudahAda = await tx.kegiatanPeserta.findUnique({
          where: { kegiatanJabatanId_pesertaId: { kegiatanJabatanId, pesertaId: peserta.id } },
        });
        if (sudahAda) return; // duplikat yg sengaja tetap diimpor — data master sudah diperbarui di atas

        const jumlahSaatIni = await tx.kegiatanPeserta.count({ where: { kegiatanJabatanId } });
        await tx.kegiatanPeserta.create({
          data: { kegiatanJabatanId, pesertaId: peserta.id, noUrut: jumlahSaatIni + 1 },
        });
      });
      berhasil++;
    } catch (err) {
      gagal.push({ baris: b.baris, nip: b.nip, pesan: err instanceof Error ? err.message : "Gagal menyimpan baris ini" });
    }
  }

  await db.auditLog.create({
    data: {
      userId: actorId,
      aksi: "peserta.import_excel",
      entitas: "kegiatan_jabatan",
      entitasId: kegiatanJabatanId,
      detail: { totalDiproses: data.baris.length, berhasil, gagal: gagal.length },
    },
  });

  return { berhasil, gagal };
}
