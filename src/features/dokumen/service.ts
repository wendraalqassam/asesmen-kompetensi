import { createHash, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import signpdf from "@signpdf/signpdf";
import { P12Signer } from "@signpdf/signer-p12";
import { pdflibAddPlaceholder } from "@signpdf/placeholder-pdf-lib";
import QRCode from "qrcode";
import { db } from "@/server/db";
import { minio, BUCKET, objectKey } from "@/server/minio";
import { verifikasiPasswordUlang } from "@/features/auth/service";
import { rekapKegiatanJabatan } from "@/features/hasil/queries";
import { LABEL_REKOMENDASI } from "@/features/skoring/hitung";
import { TandaTanganiSchema } from "@/features/dokumen/schema";
import { dokumenById } from "@/features/dokumen/queries";

const MIME_PDF = "application/pdf";

function namaFileAman(judul: string) {
  return judul
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

async function buatPdfRekap(kegiatanJabatanId: string) {
  const jabatan = await db.kegiatanJabatan.findUniqueOrThrow({
    where: { id: kegiatanJabatanId },
    include: { kegiatan: true },
  });
  const rekap = await rekapKegiatanJabatan(kegiatanJabatanId);

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);
  let page = pdf.addPage([595, 842]); // A4
  let y = 800;

  const tulis = (teks: string, x: number, ySaatIni: number, opts: { bold?: boolean; size?: number } = {}) => {
    page.drawText(teks, { x, y: ySaatIni, size: opts.size ?? 10, font: opts.bold ? fontBold : font });
  };

  tulis("BERITA ACARA REKAP HASIL PENILAIAN KOMPETENSI", 50, y, { bold: true, size: 14 });
  y -= 20;
  tulis(jabatan.kegiatan.judul, 50, y, { bold: true, size: 11 });
  y -= 16;
  tulis(`Jabatan Target: ${jabatan.namaJabatan}`, 50, y);
  y -= 14;
  tulis(`Tanggal Dokumen: ${new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "Asia/Jakarta" }).format(new Date())}`, 50, y);
  y -= 28;

  const kolom = [
    { judul: "No", x: 50, w: 25 },
    { judul: "Nama", x: 75, w: 180 },
    { judul: "Total Skor", x: 255, w: 70 },
    { judul: "JPM", x: 330, w: 55 },
    { judul: "Rekomendasi", x: 390, w: 155 },
  ];
  kolom.forEach((k) => tulis(k.judul, k.x, y, { bold: true }));
  y -= 4;
  page.drawLine({ start: { x: 50, y }, end: { x: 545, y }, thickness: 0.5, color: rgb(0, 0, 0) });
  y -= 14;

  rekap.forEach((r, i) => {
    if (y < 60) {
      page = pdf.addPage([595, 842]);
      y = 800;
    }
    tulis(String(i + 1), kolom[0].x, y);
    tulis(r.nama, kolom[1].x, y);
    tulis(r.totalSkor !== null ? r.totalSkor.toFixed(2) : "-", kolom[2].x, y);
    tulis(r.jpm !== null ? `${(r.jpm * 100).toFixed(2)}%` : "-", kolom[3].x, y);
    tulis(r.lengkap && r.rekomendasi ? LABEL_REKOMENDASI[r.rekomendasi] : "Belum Lengkap", kolom[4].x, y, { size: 9 });
    y -= 16;
  });

  return { pdfDoc: pdf, judulDokumen: `${jabatan.kegiatan.judul} - ${jabatan.namaJabatan}` };
}

/**
 * Ajukan dokumen rekap untuk ditandatangani — hanya utk Target Jabatan yang
 * sudah final (angka sudah beku, tidak berubah lagi). Satu dokumen mewakili
 * SATU Target Jabatan (docs/KONSEP-APLIKASI.md bab 1.6). Menyimpan PDF belum
 * bertanda-tangan ke MinIO, status dokumen: menunggu_ttd.
 */
export async function ajukanDokumenTtd(kegiatanJabatanId: string, actorId: string | null) {
  const jabatan = await db.kegiatanJabatan.findUniqueOrThrow({ where: { id: kegiatanJabatanId } });
  if (jabatan.status !== "final") {
    throw new Error("Target Jabatan harus difinalisasi terlebih dahulu sebelum dokumen diajukan utk ditandatangani");
  }

  const { pdfDoc, judulDokumen } = await buatPdfRekap(kegiatanJabatanId);
  const bytes = await pdfDoc.save();
  const buffer = Buffer.from(bytes);
  const sha256 = createHash("sha256").update(buffer).digest("hex");
  const namaFile = `berita-acara-${namaFileAman(judulDokumen)}-${Date.now()}.pdf`;
  const key = objectKey("exports", namaFile);

  await minio.putObject(BUCKET, key, buffer, buffer.length, { "Content-Type": MIME_PDF });

  const dokumen = await db.dokumen.create({
    data: {
      kegiatanJabatanId,
      jenis: "rekap_penilaian",
      namaFile,
      objectKey: key,
      mime: MIME_PDF,
      ukuran: BigInt(buffer.length),
      sha256,
      status: "menunggu_ttd",
      createdById: actorId,
    },
  });

  await db.auditLog.create({
    data: {
      userId: actorId,
      aksi: "dokumen.ajukan_ttd",
      entitas: "dokumen",
      entitasId: dokumen.id,
      detail: { kegiatanJabatanId },
    },
  });

  return dokumen;
}

async function unduhObjekSebagaiBuffer(key: string) {
  const stream = await minio.getObject(BUCKET, key);
  const potongan: Buffer[] = [];
  for await (const potong of stream) potongan.push(potong as Buffer);
  return Buffer.concat(potongan);
}

/**
 * Ambil isi dokumen (versi asli atau yang sudah ditandatangani) sbg Buffer,
 * dialirkan lewat route handler sendiri (api/dokumen/[id]/unduh) — BUKAN
 * presigned URL langsung ke MinIO. Presigned URL menyertakan host:port MinIO
 * (endPoint) apa adanya, yang di lingkungan ini adalah nama service Docker
 * internal ("minio:9000") atau IP LAN privat — tidak pernah bisa dijangkau
 * browser klien dari luar, beda dgn APP_URL yang memang publik. Streaming
 * lewat server sendiri otomatis ikut sesi login (RBAC) yang sudah ada, tanpa
 * perlu expose MinIO ke jaringan publik sama sekali.
 */
export async function unduhDokumen(dokumenId: string, tertandatangani: boolean) {
  const dokumen = await dokumenById(dokumenId);
  if (!dokumen) throw new Error("Dokumen tidak ditemukan");

  const ttd = dokumen.ttd[0];
  if (tertandatangani && !ttd) throw new Error("Dokumen ini belum ditandatangani");
  const key = tertandatangani && ttd ? ttd.signedObjectKey : dokumen.objectKey;

  const buffer = await unduhObjekSebagaiBuffer(key);
  return { buffer, mime: dokumen.mime, namaFile: dokumen.namaFile };
}

async function buatKodeVerifikasiUnik(): Promise<string> {
  for (let percobaan = 0; percobaan < 5; percobaan++) {
    const kode = randomBytes(9).toString("base64url"); // 12 char, URL-safe
    const sudahAda = await db.dokumenTtd.findUnique({ where: { kodeVerifikasi: kode } });
    if (!sudahAda) return kode;
  }
  throw new Error("Gagal membuat kode verifikasi unik, coba lagi");
}

/**
 * Tandatangani dokumen: verifikasi ulang password (re-auth), sisipkan QR
 * verifikasi publik + tanda tangan digital PKCS7 (Ed25519 cert self-signed
 * dev — ganti dgn sertifikat resmi sblm produksi), simpan PDF final ke
 * MinIO (immutable, file baru — tidak menimpa yang asli).
 */
export async function tandaTanganiDokumen(dokumenId: string, input: unknown, actorId: string) {
  const data = TandaTanganiSchema.parse(input);

  const password_ok = await verifikasiPasswordUlang(actorId, data.password);
  if (!password_ok) throw new Error("Password konfirmasi salah");

  const dokumen = await db.dokumen.findUniqueOrThrow({ where: { id: dokumenId } });
  if (dokumen.status !== "menunggu_ttd") {
    throw new Error("Dokumen ini tidak sedang menunggu tanda tangan");
  }

  const kodeVerifikasi = await buatKodeVerifikasiUnik();
  const asliBuffer = await unduhObjekSebagaiBuffer(dokumen.objectKey);

  const pdfDoc = await PDFDocument.load(asliBuffer);
  const halamanTerakhir = pdfDoc.getPages().at(-1)!;
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const appUrl = process.env.APP_URL ?? "http://localhost:3100";
  const urlVerifikasi = `${appUrl}/verify/${kodeVerifikasi}`;
  const qrDataUrl = await QRCode.toDataURL(urlVerifikasi, { margin: 1 });
  const qrPng = await pdfDoc.embedPng(Buffer.from(qrDataUrl.split(",")[1], "base64"));

  const qrUkuran = 90;
  halamanTerakhir.drawImage(qrPng, { x: 50, y: 30, width: qrUkuran, height: qrUkuran });
  halamanTerakhir.drawText("Dokumen ini ditandatangani secara elektronik.", { x: 150, y: 90, size: 8, font });
  halamanTerakhir.drawText(`Kode verifikasi: ${kodeVerifikasi}`, { x: 150, y: 78, size: 8, font });
  halamanTerakhir.drawText(`Pindai QR atau kunjungi ${urlVerifikasi}`, { x: 150, y: 66, size: 8, font });

  pdflibAddPlaceholder({
    pdfDoc,
    reason: "Pengesahan Berita Acara Rekap Hasil Penilaian Kompetensi",
    contactInfo: "admin@instansi.go.id",
    name: "Penilaian Kompetensi",
    location: "Indonesia",
  });

  const bytesBelumTtd = await pdfDoc.save({ useObjectStreams: false });

  const p12 = readFileSync("certs/ttd-dev.p12");
  const passphrase = process.env.TTD_CERT_PASSPHRASE;
  if (!passphrase) throw new Error("TTD_CERT_PASSPHRASE belum di-set");
  const signer = new P12Signer(p12, { passphrase });

  const bytesTertandatangani = await signpdf.sign(Buffer.from(bytesBelumTtd), signer);
  const signedSha256 = createHash("sha256").update(bytesTertandatangani).digest("hex");
  const namaFileTtd = dokumen.namaFile.replace(/\.pdf$/, "-ttd.pdf");
  const signedKey = objectKey("dokumenResmi", namaFileTtd);

  await minio.putObject(BUCKET, signedKey, bytesTertandatangani, bytesTertandatangani.length, {
    "Content-Type": MIME_PDF,
  });

  const [ttd] = await db.$transaction([
    db.dokumenTtd.create({
      data: {
        dokumenId,
        ditandatanganiOlehId: actorId,
        metode: "digital_signature",
        kodeVerifikasi,
        signedObjectKey: signedKey,
        signedSha256,
        catatan: data.catatan,
      },
    }),
    db.dokumen.update({ where: { id: dokumenId }, data: { status: "ditandatangani" } }),
    db.auditLog.create({
      data: {
        userId: actorId,
        aksi: "dokumen.tandatangani",
        entitas: "dokumen",
        entitasId: dokumenId,
        detail: { kodeVerifikasi },
      },
    }),
  ]);

  return ttd;
}
