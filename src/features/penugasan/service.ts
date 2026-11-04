import ExcelJS from "exceljs";
import { db } from "@/server/db";
import { TugaskanAsesorSchema } from "@/features/penugasan/schema";
import { metodeAsesorJabatan } from "@/features/kegiatan-jabatan/queries";
import { daftarPesertaKegiatan } from "@/features/peserta/queries";
import { daftarAsesor, penugasanKegiatan } from "@/features/penugasan/queries";

/**
 * Tetapkan (atau ganti) asesor untuk satu pasangan peserta+metode.
 * Menolak metode yang diinput admin (SJT) dan pengguna yang bukan asesor,
 * agar plotting tidak bisa menghasilkan data yang melanggar aturan bisnis.
 */
export async function tugaskanAsesor(input: unknown, actorId: string | null) {
  const data = TugaskanAsesorSchema.parse(input);

  const [kegiatanPeserta, metode, asesor] = await Promise.all([
    db.kegiatanPeserta.findUniqueOrThrow({
      where: { id: data.kegiatanPesertaId },
      include: { kegiatanJabatan: true },
    }),
    db.metode.findUniqueOrThrow({ where: { id: data.metodeId } }),
    db.user.findUniqueOrThrow({ where: { id: data.asesorId } }),
  ]);

  if (
    kegiatanPeserta.kegiatanJabatan.status === "review" ||
    kegiatanPeserta.kegiatanJabatan.status === "final"
  ) {
    throw new Error(
      `Plotting asesor tidak dapat diubah karena status kegiatan sudah tahap ${kegiatanPeserta.kegiatanJabatan.status}`,
    );
  }

  if (metode.inputOleh !== "asesor") {
    throw new Error(`${metode.nama} diinput admin (bukan asesor), tidak memerlukan plotting`);
  }
  if (asesor.role !== "asesor") {
    throw new Error("Pengguna yang dipilih bukan akun asesor");
  }

  const penugasan = await db.$transaction(async (tx) => {
    const hasil = await tx.penugasanAsesor.upsert({
      where: {
        kegiatanPesertaId_metodeId: { kegiatanPesertaId: data.kegiatanPesertaId, metodeId: data.metodeId },
      },
      update: { asesorId: data.asesorId },
      create: {
        kegiatanPesertaId: data.kegiatanPesertaId,
        metodeId: data.metodeId,
        asesorId: data.asesorId,
      },
    });

    // Wariskan/alihkan nilai penilaian yang sudah ada pada peserta & metode ini ke asesor baru
    await tx.penilaian.updateMany({
      where: {
        kegiatanPesertaId: data.kegiatanPesertaId,
        metodeId: data.metodeId,
      },
      data: {
        dinilaiOlehId: data.asesorId,
      },
    });

    await tx.auditLog.create({
      data: {
        userId: actorId,
        aksi: "penugasan.tetapkan",
        entitas: "penugasan_asesor",
        entitasId: hasil.id,
        detail: { kegiatanPesertaId: data.kegiatanPesertaId, metodeId: data.metodeId, asesorId: data.asesorId },
      },
    });

    return hasil;
  });

  return penugasan;
}

// ===== EXPORT & IMPORT PLOTTING ASESOR VIA EXCEL =====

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
 * Generate file template Excel untuk Plotting Asesor Target Jabatan ini.
 * Berisi daftar peserta yang sudah terdaftar + metode simulasi aktif yang butuh asesor.
 * Dilengkapi dropdown list pilihan asesor yang merujuk ke sheet 'Daftar Asesor'.
 */
export async function templatePlottingAsesorBuffer(kegiatanJabatanId: string): Promise<Buffer> {
  const [peserta, metode, asesor, penugasan] = await Promise.all([
    daftarPesertaKegiatan(kegiatanJabatanId),
    metodeAsesorJabatan(kegiatanJabatanId),
    daftarAsesor(),
    penugasanKegiatan(kegiatanJabatanId),
  ]);

  const petaPenugasan = new Map<string, string>(); // `${kpId}:${metodeId}` -> namaAsesor
  for (const p of penugasan) {
    petaPenugasan.set(`${p.kegiatanPesertaId}:${p.metodeId}`, p.asesor.nama);
  }

  const wb = new ExcelJS.Workbook();
  wb.creator = "Penilaian Kompetensi";
  wb.created = new Date();

  // Sheet 1: Plotting Asesor
  const ws = wb.addWorksheet("Plotting Asesor");

  const header = ["No", "NIP", "Nama Peserta", ...metode.map((m) => m.nama)];
  const headerRow = ws.addRow(header);
  headerRow.font = { bold: true };
  headerRow.height = 24;
  headerRow.alignment = { vertical: "middle" };

  ws.getColumn(1).width = 8;
  ws.getColumn(1).alignment = { horizontal: "center" };
  ws.getColumn(2).width = 24;
  ws.getColumn(2).numFmt = "@"; // Format teks untuk NIP agar tidak terpotong
  ws.getColumn(3).width = 32;

  metode.forEach((_, idx) => {
    const col = ws.getColumn(4 + idx);
    col.width = 30;
  });

  for (let i = 0; i < peserta.length; i++) {
    const kp = peserta[i];
    const baris = [
      kp.noUrut ?? i + 1,
      kp.peserta.nip,
      kp.peserta.nama,
      ...metode.map((m) => petaPenugasan.get(`${kp.id}:${m.id}`) ?? ""),
    ];
    ws.addRow(baris);
  }

  // Sheet 2: Daftar Asesor (Referensi)
  const wsAsesor = wb.addWorksheet("Daftar Asesor");
  const headerAsesor = wsAsesor.addRow(["Nama Asesor", "Email / Username"]);
  headerAsesor.font = { bold: true };
  headerAsesor.height = 24;
  wsAsesor.getColumn(1).width = 35;
  wsAsesor.getColumn(2).width = 35;

  for (const a of asesor) {
    wsAsesor.addRow([a.nama, a.email]);
  }

  // Tambahkan Data Validation (Dropdown) ke kolom metode pada sheet Plotting Asesor
  if (asesor.length > 0 && peserta.length > 0) {
    const batasBaris = Math.max(peserta.length + 50, 100);
    for (let r = 2; r <= batasBaris; r++) {
      for (let c = 4; c < 4 + metode.length; c++) {
        ws.getCell(r, c).dataValidation = {
          type: "list",
          allowBlank: true,
          formulae: [`'Daftar Asesor'!$A$2:$A$${asesor.length + 1}`],
          showErrorMessage: true,
          errorTitle: "Asesor Tidak Terdaftar",
          error: "Silakan pilih nama asesor dari daftar pilihan yang tersedia.",
        };
      }
    }
  }

  return Buffer.from(await wb.xlsx.writeBuffer());
}

export type StatusBarisImportPlotting = "valid" | "duplikat" | "error";

export interface ItemMetodePlotting {
  metodeId: number;
  metodeNama: string;
  asesorId: string | null;
  asesorNama: string | null;
  error?: string;
}

export interface BarisPreviewImportPlotting {
  baris: number;
  nip: string;
  nama: string;
  kegiatanPesertaId?: string;
  plotting: ItemMetodePlotting[];
  status: StatusBarisImportPlotting;
  bisaDicentang: boolean;
  pesan?: string;
}

function normalizeStr(s: string) {
  return s.toLowerCase().replace(/\s+/g, " ").trim();
}

/**
 * Mencari asesor berdasarkan teks yang diinput (bisa Nama Asesor, Email, atau format Gabungan).
 */
function cariAsesor(
  raw: string,
  asesor: { id: string; nama: string; email: string; isActive: boolean }[],
  byNama: Map<string, { id: string; nama: string; email: string; isActive: boolean }>,
  byEmail: Map<string, { id: string; nama: string; email: string; isActive: boolean }>,
) {
  const norm = normalizeStr(raw);
  if (!norm || norm === "-") return null;

  // 1. Cocok persis nama
  if (byNama.has(norm)) return byNama.get(norm)!;

  // 2. Cocok persis email
  if (byEmail.has(norm)) return byEmail.get(norm)!;

  // 3. Cocok email dalam kurung atau teks, misal "Nama (email@domain.com)"
  const emailMatch = norm.match(/[\w.-]+@[\w.-]+\.\w+/);
  if (emailMatch && byEmail.has(emailMatch[0])) {
    return byEmail.get(emailMatch[0])!;
  }

  // 4. Pencocokan substring nama unik (jika hanya ada 1 asesor yang namanya memuat kata tersebut)
  const cocok = asesor.filter((a) => {
    const an = normalizeStr(a.nama);
    return an.includes(norm) || norm.includes(an);
  });
  if (cocok.length === 1) return cocok[0];

  return null;
}

/**
 * Baca file Excel plotting asesor, validasi baris & asesor per metode — hanya pratinjau (belum disimpan ke DB).
 */
export async function previewImportPlotting(
  kegiatanJabatanId: string,
  buffer: Buffer,
): Promise<BarisPreviewImportPlotting[]> {
  await db.kegiatanJabatan.findUniqueOrThrow({ where: { id: kegiatanJabatanId } });

  const [peserta, metode, semuaAsesor] = await Promise.all([
    daftarPesertaKegiatan(kegiatanJabatanId),
    metodeAsesorJabatan(kegiatanJabatanId),
    db.user.findMany({
      where: { role: "asesor" },
      select: { id: true, nama: true, email: true, isActive: true },
    }),
  ]);

  const pesertaPerNip = new Map(peserta.map((kp) => [normalizeStr(kp.peserta.nip), kp]));
  const asesorByNama = new Map<string, (typeof semuaAsesor)[0]>();
  const asesorByEmail = new Map<string, (typeof semuaAsesor)[0]>();
  for (const a of semuaAsesor) {
    asesorByNama.set(normalizeStr(a.nama), a);
    asesorByEmail.set(normalizeStr(a.email), a);
  }

  const wb = new ExcelJS.Workbook();
  // @ts-expect-error - konflik @types/node ganda milik exceljs, bukan bug nyata
  await wb.xlsx.load(buffer);
  const ws = wb.getWorksheet("Plotting Asesor") ?? wb.worksheets[0];
  if (!ws) throw new Error("File Excel tidak memiliki sheet yang valid.");

  // Deteksi kolom header (baris 1)
  const headerRow = ws.getRow(1);
  let colNip = -1;
  let colNama = -1;
  const colMetode = new Map<number, { colIdx: number; nama: string }>(); // metodeId -> { colIdx, nama }

  headerRow.eachCell((cell, colNumber) => {
    const txt = normalizeStr(selTeks(cell) ?? "");
    if (txt === "nip") colNip = colNumber;
    else if (txt.includes("nama")) colNama = colNumber;
    else {
      for (const m of metode) {
        if (txt === normalizeStr(m.nama) || txt === normalizeStr(m.kode) || txt.includes(normalizeStr(m.kode))) {
          colMetode.set(m.id, { colIdx: colNumber, nama: m.nama });
        }
      }
    }
  });

  if (colNip === -1) {
    throw new Error("Kolom header 'NIP' tidak ditemukan pada baris pertama file Excel.");
  }

  const hasil: BarisPreviewImportPlotting[] = [];
  const nipTerlihat = new Set<string>();

  for (let r = 2; r <= ws.rowCount; r++) {
    const row = ws.getRow(r);
    const nipRaw = selTeks(row.getCell(colNip));
    const namaRaw = colNama !== -1 ? selTeks(row.getCell(colNama)) : undefined;

    // Cek apakah seluruh sel pada baris ini kosong
    const adaNilai = row.actualCellCount > 0 && Array.from({ length: ws.columnCount }, (_, i) => i + 1).some((c) => !!selTeks(row.getCell(c)));
    if (!adaNilai) continue;

    if (!nipRaw) {
      hasil.push({
        baris: r,
        nip: "",
        nama: namaRaw ?? "-",
        plotting: [],
        status: "error",
        bisaDicentang: false,
        pesan: "NIP kosong pada baris ini",
      });
      continue;
    }

    const nipNorm = normalizeStr(nipRaw).replace(/[^0-9a-zA-Z]/g, "");
    const kp = pesertaPerNip.get(nipNorm);

    // Cek duplikasi NIP di dalam file
    if (nipTerlihat.has(nipNorm)) {
      hasil.push({
        baris: r,
        nip: nipRaw,
        nama: namaRaw ?? kp?.peserta.nama ?? "-",
        kegiatanPesertaId: kp?.id,
        plotting: [],
        status: "duplikat",
        bisaDicentang: false,
        pesan: "NIP kembar dalam file — baris sebelumnya yang digunakan",
      });
      continue;
    }
    nipTerlihat.add(nipNorm);

    if (!kp) {
      hasil.push({
        baris: r,
        nip: nipRaw,
        nama: namaRaw ?? "-",
        plotting: [],
        status: "error",
        bisaDicentang: false,
        pesan: "NIP tidak terdaftar sebagai peserta Target Jabatan ini",
      });
      continue;
    }

    // Baca kolom metode dan validasi asesor
    const plottingItems: ItemMetodePlotting[] = [];
    const pesanErrorMetode: string[] = [];

    for (const m of metode) {
      const meta = colMetode.get(m.id);
      if (!meta) {
        plottingItems.push({
          metodeId: m.id,
          metodeNama: m.nama,
          asesorId: null,
          asesorNama: null,
        });
        continue;
      }

      const inputVal = selTeks(row.getCell(meta.colIdx));
      if (!inputVal || inputVal === "-") {
        plottingItems.push({
          metodeId: m.id,
          metodeNama: m.nama,
          asesorId: null,
          asesorNama: null,
        });
      } else {
        const found = cariAsesor(inputVal, semuaAsesor, asesorByNama, asesorByEmail);
        if (found) {
          if (!found.isActive) {
            plottingItems.push({
              metodeId: m.id,
              metodeNama: m.nama,
              asesorId: null,
              asesorNama: found.nama,
              error: `Asesor '${found.nama}' saat ini non-aktif`,
            });
            pesanErrorMetode.push(`${m.nama}: '${found.nama}' non-aktif`);
          } else {
            plottingItems.push({
              metodeId: m.id,
              metodeNama: m.nama,
              asesorId: found.id,
              asesorNama: found.nama,
            });
          }
        } else {
          plottingItems.push({
            metodeId: m.id,
            metodeNama: m.nama,
            asesorId: null,
            asesorNama: inputVal,
            error: `Asesor '${inputVal}' tidak terdaftar`,
          });
          pesanErrorMetode.push(`${m.nama}: '${inputVal}' tidak terdaftar`);
        }
      }
    }

    const adaError = pesanErrorMetode.length > 0;
    hasil.push({
      baris: r,
      nip: kp.peserta.nip,
      nama: kp.peserta.nama,
      kegiatanPesertaId: kp.id,
      plotting: plottingItems,
      status: adaError ? "error" : "valid",
      bisaDicentang: !adaError,
      pesan: adaError ? pesanErrorMetode.join("; ") : undefined,
    });
  }

  return hasil;
}

export interface BarisImportPlottingPayload {
  kegiatanPesertaId: string;
  plotting: { metodeId: number; asesorId: string | null }[];
}

/**
 * Terapkan hasil import plotting asesor secara batch ke database.
 */
export async function importPlottingBanyak(
  kegiatanJabatanId: string,
  baris: BarisImportPlottingPayload[],
  actorId: string | null,
): Promise<{ totalPeserta: number; totalPenugasan: number }> {
  const kj = await db.kegiatanJabatan.findUniqueOrThrow({ where: { id: kegiatanJabatanId } });
  if (kj.status === "review" || kj.status === "final") {
    throw new Error(`Import plotting asesor tidak dapat dilakukan karena status kegiatan sudah tahap ${kj.status}`);
  }

  let totalPenugasan = 0;

  await db.$transaction(async (tx) => {
    for (const b of baris) {
      for (const p of b.plotting) {
        if (p.asesorId) {
          await tx.penugasanAsesor.upsert({
            where: {
              kegiatanPesertaId_metodeId: {
                kegiatanPesertaId: b.kegiatanPesertaId,
                metodeId: p.metodeId,
              },
            },
            update: { asesorId: p.asesorId },
            create: {
              kegiatanPesertaId: b.kegiatanPesertaId,
              metodeId: p.metodeId,
              asesorId: p.asesorId,
            },
          });
          // Wariskan/alihkan nilai penilaian yang sudah ada pada peserta & metode ini ke asesor baru
          await tx.penilaian.updateMany({
            where: {
              kegiatanPesertaId: b.kegiatanPesertaId,
              metodeId: p.metodeId,
            },
            data: {
              dinilaiOlehId: p.asesorId,
            },
          });
          totalPenugasan++;
        } else {
          // Jika dikosongkan pada file Excel, hapus penugasan sebelumnya (jika ada)
          await tx.penugasanAsesor.deleteMany({
            where: {
              kegiatanPesertaId: b.kegiatanPesertaId,
              metodeId: p.metodeId,
            },
          });
        }
      }
    }

    await tx.auditLog.create({
      data: {
        userId: actorId,
        aksi: "penugasan.import_excel",
        entitas: "kegiatan_jabatan",
        entitasId: kegiatanJabatanId,
        detail: { totalPeserta: baris.length, totalPenugasan },
      },
    });
  });

  return { totalPeserta: baris.length, totalPenugasan };
}
