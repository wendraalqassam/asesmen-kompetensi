import { createHash } from "node:crypto";
import ExcelJS from "exceljs";
import { db } from "@/server/db";
import { minio, BUCKET, objectKey } from "@/server/minio";
import { rekapKegiatanJabatan } from "@/features/hasil/queries";
import { daftarPesertaKegiatan } from "@/features/peserta/queries";
import { LABEL_REKOMENDASI } from "@/features/skoring/hitung";

const MIME_XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

const LABEL_JENIS_KELAMIN: Record<string, string> = { laki_laki: "Laki-laki", perempuan: "Perempuan" };

function namaFileAman(judul: string) {
  return judul
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/**
 * HTML dari EditorWysiwyg (Tiptap, cuma p/strong/em/ul/ol/li — heading &
 * blockquote dimatikan) jadi teks polos utk sel Excel. Bukan parser HTML
 * umum — sengaja regex sederhana krn permukaan tag-nya memang dibatasi
 * editornya sendiri, bukan dari input bebas/luar.
 */
function htmlKeTeks(html: string | null): string {
  if (!html) return "";
  return html
    .replace(/<li[^>]*>/gi, "- ")
    .replace(/<\/(li|p)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

function formatEvidenceCell(
  p?: {
    evidence: string | null;
    indikator: string | null;
    dinilaiOleh?: { nama: string } | null;
  } | null
): string {
  if (!p) return "-";
  const teks = htmlKeTeks(p.evidence);
  const parts: string[] = [];
  if (teks) parts.push(teks);
  if (p.indikator) parts.push(`Indikator: ${p.indikator}`);
  if (p.dinilaiOleh?.nama && (teks || p.indikator)) {
    parts.push(`(Asesor: ${p.dinilaiOleh.nama})`);
  }
  return parts.length > 0 ? parts.join("\n\n") : "-";
}

/**
 * Buat file Excel rekap hasil satu Target Jabatan, unggah ke MinIO (prefix
 * exports/), dan catat sebagai dokumen (audit trail). Dua sheet saja:
 * 1. "Rekap Hasil": identitas peserta lengkap (No, Nama Peserta, NIP, dst) + capaian
 *    per kompetensi + total/JPM/rekomendasi.
 * 2. "Detail Penilaian": matriks horizontal (1 baris per peserta) yang membentang
 *    ke samping mencakup Skor per Metode x Kompetensi, Hasil Akhir, dan Catatan
 *    Evidence / Narasi Asesor per metode simulasi.
 */
export async function generateRekapExcel(kegiatanJabatanId: string, actorId: string | null) {
  const jabatan = await db.kegiatanJabatan.findUniqueOrThrow({
    where: { id: kegiatanJabatanId },
    include: { kegiatan: true, kompetensi: { include: { kompetensi: true } } },
  });
  const kompetensi = jabatan.kompetensi.map((kjk) => kjk.kompetensi).sort((a, b) => a.urutan - b.urutan);
  const [rekap, pesertaList, penilaianSemua, mkList] = await Promise.all([
    rekapKegiatanJabatan(kegiatanJabatanId),
    daftarPesertaKegiatan(kegiatanJabatanId),
    db.penilaian.findMany({
      where: { kegiatanPeserta: { kegiatanJabatanId } },
      include: {
        kegiatanPeserta: { include: { peserta: true } },
        metode: true,
        kompetensi: true,
        dinilaiOleh: true,
        skalaNilaiOpsi: true,
      },
      orderBy: [{ kegiatanPeserta: { noUrut: "asc" } }, { metode: { urutan: "asc" } }, { kompetensi: { urutan: "asc" } }],
    }),
    db.kegiatanJabatanMetodeKompetensi.findMany({
      where: { kegiatanJabatanId },
      include: { metode: true, kompetensi: true },
      orderBy: [{ metode: { urutan: "asc" } }, { kompetensi: { urutan: "asc" } }],
    }),
  ]);
  const pesertaPerId = new Map(pesertaList.map((kp) => [kp.id, kp.peserta]));

  const judulDokumen = `${jabatan.kegiatan.judul} - ${jabatan.namaJabatan}`;

  const wb = new ExcelJS.Workbook();
  wb.creator = "Penilaian Kompetensi";
  wb.created = new Date();

  // ===== Sheet 1: Rekap Hasil =====
  const wsRekap = wb.addWorksheet("Rekap Hasil");
  wsRekap.views = [{ state: "frozen", xSplit: 3, ySplit: 3 }];

  const headerRekap = [
    "No",
    "Nama Peserta",
    "NIP",
    "Jabatan Saat Ini",
    "Jabatan Target",
    "Pangkat/Golongan",
    "Pendidikan Terakhir",
    "Jenis Kelamin",
    "Unit Kerja/Satuan Kerja",
    "Unit Organisasi Induk",
    ...kompetensi.map((k) => k.kode),
    "Total Skor",
    "Total Standar",
    "JPM (%)",
    "Rekomendasi",
  ];

  wsRekap.mergeCells(1, 1, 1, headerRekap.length);
  wsRekap.getCell(1, 1).value = judulDokumen;
  wsRekap.getCell(1, 1).font = { bold: true, size: 14 };

  const headerRowRekap = wsRekap.getRow(3);
  headerRowRekap.values = headerRekap;
  headerRowRekap.font = { bold: true };
  headerRowRekap.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE5E7EB" } };
    cell.border = { bottom: { style: "thin" } };
    cell.alignment = { horizontal: "center", vertical: "middle" };
  });

  rekap.forEach((r, i) => {
    const p = pesertaPerId.get(r.kegiatanPesertaId);
    const perKompetensi = new Map(r.perKompetensi.map((k) => [k.nama, k.capaian]));
    wsRekap.addRow([
      i + 1,
      r.nama,
      p?.nip ?? "-",
      p?.jabatanSaatIni ?? "-",
      p?.jabatanTarget ?? "-",
      p?.pangkatGolongan ?? "-",
      p?.pendidikanTerakhir ?? "-",
      p?.jenisKelamin ? (LABEL_JENIS_KELAMIN[p.jenisKelamin] ?? p.jenisKelamin) : "-",
      p?.unitKerja ?? "-",
      p?.unitOrganisasiInduk ?? "-",
      ...kompetensi.map((k) => Number((perKompetensi.get(k.nama) ?? 0).toFixed(2))),
      r.totalSkor !== null ? Number(r.totalSkor.toFixed(2)) : "-",
      r.totalStandar !== null ? Number(r.totalStandar.toFixed(2)) : "-",
      r.jpm !== null ? Number((r.jpm * 100).toFixed(2)) : "-",
      r.lengkap && r.rekomendasi ? (LABEL_REKOMENDASI[r.rekomendasi] ?? r.rekomendasi) : "Belum Lengkap",
    ]);
  });

  wsRekap.columns.forEach((col) => {
    col.width = 16;
  });
  wsRekap.getColumn(1).width = 6;  // No
  wsRekap.getColumn(2).width = 30; // Nama Peserta
  wsRekap.getColumn(3).width = 24; // NIP

  // ===== Sheet 2: Detail Penilaian (Horizontal: Skor per Metode + Hasil Akhir + Evidence Asesor) =====
  const wsDetail = wb.addWorksheet("Detail Penilaian");
  wsDetail.views = [{ state: "frozen", xSplit: 3, ySplit: 2 }];

  type MetodeGroup = {
    metode: { id: number; kode: string; nama: string; urutan: number; inputOleh: string };
    kompetensiList: Array<{ id: number; kode: string; nama: string; urutan: number }>;
  };

  const metodeMap = new Map<number, MetodeGroup>();
  for (const item of mkList) {
    let entry = metodeMap.get(item.metodeId);
    if (!entry) {
      entry = { metode: item.metode, kompetensiList: [] };
      metodeMap.set(item.metodeId, entry);
    }
    if (!entry.kompetensiList.some((k) => k.id === item.kompetensiId)) {
      entry.kompetensiList.push(item.kompetensi);
    }
  }

  // Fallback memastikan bila ada penilaian yang tercatat di luar mkList
  for (const p of penilaianSemua) {
    let entry = metodeMap.get(p.metodeId);
    if (!entry) {
      entry = { metode: p.metode, kompetensiList: [] };
      metodeMap.set(p.metodeId, entry);
    }
    if (!entry.kompetensiList.some((k) => k.id === p.kompetensiId)) {
      entry.kompetensiList.push(p.kompetensi);
    }
  }

  const metodeList = Array.from(metodeMap.values()).sort((a, b) => a.metode.urutan - b.metode.urutan);
  for (const m of metodeList) {
    m.kompetensiList.sort((a, b) => a.urutan - b.urutan);
  }

  const metodeEvidenceList = metodeList.filter(
    (m) =>
      m.metode.inputOleh === "asesor" ||
      penilaianSemua.some((p) => p.metodeId === m.metode.id && (p.evidence || p.indikator))
  );

  const penilaianMap = new Map<string, (typeof penilaianSemua)[number]>();
  for (const p of penilaianSemua) {
    penilaianMap.set(`${p.kegiatanPesertaId}_${p.metodeId}_${p.kompetensiId}`, p);
  }

  type HeaderRegion = {
    startCol: number;
    endCol: number;
    title: string;
    bgColor1: string;
    bgColor2: string;
  };

  const regions: HeaderRegion[] = [];

  // Region 1: Identitas Peserta
  regions.push({
    startCol: 1,
    endCol: 3,
    title: "IDENTITAS PESERTA",
    bgColor1: "FFE5E7EB", // gray-200
    bgColor2: "FFF3F4F6", // gray-100
  });
  wsDetail.getCell(2, 1).value = "No";
  wsDetail.getCell(2, 2).value = "Nama Peserta";
  wsDetail.getCell(2, 3).value = "NIP";
  let colIndex = 4;

  // Region 2: Skor per Metode
  for (const m of metodeList) {
    if (m.kompetensiList.length === 0) continue;
    const start = colIndex;
    const end = start + m.kompetensiList.length - 1;
    regions.push({
      startCol: start,
      endCol: end,
      title: `${m.metode.nama} (${m.metode.kode})`,
      bgColor1: "FFDBEAFE", // blue-100
      bgColor2: "FFEBF5FF", // blue-50
    });
    m.kompetensiList.forEach((k, idx) => {
      wsDetail.getCell(2, start + idx).value = k.kode;
    });
    colIndex = end + 1;
  }

  // Region 3: Hasil Akhir
  const hasilStart = colIndex;
  const hasilEnd = hasilStart + 3;
  regions.push({
    startCol: hasilStart,
    endCol: hasilEnd,
    title: "HASIL AKHIR",
    bgColor1: "FFDCFCE7", // emerald-100
    bgColor2: "FFF0FDF4", // emerald-50
  });
  wsDetail.getCell(2, hasilStart).value = "Total Skor";
  wsDetail.getCell(2, hasilStart + 1).value = "Total Standar";
  wsDetail.getCell(2, hasilStart + 2).value = "JPM (%)";
  wsDetail.getCell(2, hasilStart + 3).value = "Rekomendasi";
  colIndex = hasilEnd + 1;

  // Region 4: Evidence per Metode Asesor
  for (const m of metodeEvidenceList) {
    if (m.kompetensiList.length === 0) continue;
    const start = colIndex;
    const end = start + m.kompetensiList.length - 1;
    regions.push({
      startCol: start,
      endCol: end,
      title: `EVIDENCE: ${m.metode.nama} (${m.metode.kode})`,
      bgColor1: "FFFEF3C7", // amber-100
      bgColor2: "FFFFFBEB", // amber-50
    });
    m.kompetensiList.forEach((k, idx) => {
      wsDetail.getCell(2, start + idx).value = k.kode;
    });
    colIndex = end + 1;
  }

  const totalCols = colIndex - 1;
  const borderThin: Partial<ExcelJS.Borders> = {
    top: { style: "thin" },
    bottom: { style: "thin" },
    left: { style: "thin" },
    right: { style: "thin" },
  };

  const row1 = wsDetail.getRow(1);
  const row2 = wsDetail.getRow(2);
  row1.height = 28;
  row2.height = 24;

  for (const reg of regions) {
    if (reg.startCol < reg.endCol) {
      wsDetail.mergeCells(1, reg.startCol, 1, reg.endCol);
    }
    const cell1 = wsDetail.getCell(1, reg.startCol);
    cell1.value = reg.title;

    for (let c = reg.startCol; c <= reg.endCol; c++) {
      const topCell = wsDetail.getCell(1, c);
      topCell.font = { bold: true, size: 10, color: { argb: "FF1F2937" } };
      topCell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
      topCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: reg.bgColor1 } };
      topCell.border = borderThin;

      const subCell = wsDetail.getCell(2, c);
      subCell.font = { bold: true, size: 10, color: { argb: "FF1F2937" } };
      subCell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
      subCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: reg.bgColor2 } };
      subCell.border = borderThin;
    }
  }

  // Data rows (1 row per peserta)
  rekap.forEach((r, i) => {
    const pInfo = pesertaPerId.get(r.kegiatanPesertaId);
    const rowValues: (string | number)[] = [
      i + 1,
      r.nama,
      pInfo?.nip ?? "-",
    ];

    // Skor per metode
    for (const m of metodeList) {
      for (const k of m.kompetensiList) {
        const pen = penilaianMap.get(`${r.kegiatanPesertaId}_${m.metode.id}_${k.id}`);
        rowValues.push(pen ? Number(Number(pen.skor).toFixed(2)) : "-");
      }
    }

    // Hasil Akhir
    rowValues.push(
      r.totalSkor !== null ? Number(r.totalSkor.toFixed(2)) : "-",
      r.totalStandar !== null ? Number(r.totalStandar.toFixed(2)) : "-",
      r.jpm !== null ? Number((r.jpm * 100).toFixed(2)) : "-",
      r.lengkap && r.rekomendasi ? (LABEL_REKOMENDASI[r.rekomendasi] ?? r.rekomendasi) : "Belum Lengkap"
    );

    // Evidence per metode asesor
    for (const m of metodeEvidenceList) {
      for (const k of m.kompetensiList) {
        const pen = penilaianMap.get(`${r.kegiatanPesertaId}_${m.metode.id}_${k.id}`);
        rowValues.push(formatEvidenceCell(pen));
      }
    }

    const dataRow = wsDetail.addRow(rowValues);
    let col = 1;
    // No
    dataRow.getCell(col++).alignment = { horizontal: "center", vertical: "middle" };
    // Nama Peserta
    dataRow.getCell(col++).alignment = { horizontal: "left", vertical: "middle" };
    // NIP
    dataRow.getCell(col++).alignment = { horizontal: "center", vertical: "middle" };

    // Skor per metode
    for (const m of metodeList) {
      for (let kIdx = 0; kIdx < m.kompetensiList.length; kIdx++) {
        dataRow.getCell(col++).alignment = { horizontal: "center", vertical: "middle" };
      }
    }

    // Hasil Akhir
    dataRow.getCell(col++).alignment = { horizontal: "center", vertical: "middle" }; // Total Skor
    dataRow.getCell(col++).alignment = { horizontal: "center", vertical: "middle" }; // Total Standar
    dataRow.getCell(col++).alignment = { horizontal: "center", vertical: "middle" }; // JPM (%)
    dataRow.getCell(col++).alignment = { horizontal: "center", vertical: "middle" }; // Rekomendasi

    // Evidence
    for (const m of metodeEvidenceList) {
      for (let kIdx = 0; kIdx < m.kompetensiList.length; kIdx++) {
        dataRow.getCell(col++).alignment = { horizontal: "left", vertical: "top", wrapText: true };
      }
    }

    // Border data row
    for (let c = 1; c <= totalCols; c++) {
      dataRow.getCell(c).border = {
        top: { style: "thin", color: { argb: "FFE5E7EB" } },
        bottom: { style: "thin", color: { argb: "FFE5E7EB" } },
        left: { style: "thin", color: { argb: "FFE5E7EB" } },
        right: { style: "thin", color: { argb: "FFE5E7EB" } },
      };
    }
  });

  // Column widths
  wsDetail.getColumn(1).width = 6;  // No
  wsDetail.getColumn(2).width = 30; // Nama Peserta
  wsDetail.getColumn(3).width = 24; // NIP

  let currCol = 4;
  for (const m of metodeList) {
    for (let i = 0; i < m.kompetensiList.length; i++) {
      wsDetail.getColumn(currCol++).width = 10;
    }
  }

  // Hasil akhir
  wsDetail.getColumn(currCol++).width = 14; // Total Skor
  wsDetail.getColumn(currCol++).width = 14; // Total Standar
  wsDetail.getColumn(currCol++).width = 12; // JPM (%)
  wsDetail.getColumn(currCol++).width = 24; // Rekomendasi

  // Evidence
  for (const m of metodeEvidenceList) {
    for (let i = 0; i < m.kompetensiList.length; i++) {
      wsDetail.getColumn(currCol++).width = 38;
    }
  }

  const buffer = Buffer.from(await wb.xlsx.writeBuffer());
  const sha256 = createHash("sha256").update(buffer).digest("hex");
  const namaFile = `rekap-${namaFileAman(judulDokumen)}-${Date.now()}.xlsx`;
  const key = objectKey("exports", namaFile);

  await minio.putObject(BUCKET, key, buffer, buffer.length, { "Content-Type": MIME_XLSX });

  const dokumen = await db.dokumen.create({
    data: {
      kegiatanJabatanId,
      jenis: "rekap_penilaian",
      namaFile,
      objectKey: key,
      mime: MIME_XLSX,
      ukuran: BigInt(buffer.length),
      sha256,
      createdById: actorId,
    },
  });

  await db.auditLog.create({
    data: {
      userId: actorId,
      aksi: "export.rekap_excel",
      entitas: "dokumen",
      entitasId: dokumen.id,
      detail: { kegiatanJabatanId, namaFile },
    },
  });

  return { buffer, namaFile };
}
