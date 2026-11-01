import { z } from "zod";

export const TambahPesertaSchema = z.object({
  nip: z
    .string()
    .trim()
    .regex(/^\d{18}$/, "NIP harus 18 digit angka (format NIP PNS)"),
  nama: z.string().trim().min(3, "Nama minimal 3 karakter").max(200),
  jabatanSaatIni: z.string().trim().max(200).optional(),
  jabatanTarget: z.string().trim().max(200).optional(),
  unitKerja: z.string().trim().max(200).optional(),
  pangkatGolongan: z.string().trim().max(200).optional(),
  pendidikanTerakhir: z.string().trim().max(200).optional(),
  jenisKelamin: z.enum(["laki_laki", "perempuan"]).optional(),
  unitOrganisasiInduk: z.string().trim().max(200).optional(),
});

export type TambahPesertaInput = z.infer<typeof TambahPesertaSchema>;

// Baris hasil pratinjau import Excel yang dicentang admin & dikirim balik utk
// benar-benar diimpor — sama field-nya dgn TambahPesertaSchema, plus nomor
// baris di file asli (utk laporan berhasil/gagal per baris).
const BarisImportSchema = TambahPesertaSchema.extend({ baris: z.coerce.number().int() });

export const ImportPesertaBanyakSchema = z.object({
  baris: z.array(BarisImportSchema).min(1, "Pilih minimal 1 baris untuk diimpor").max(1000),
});

export type ImportPesertaBanyakInput = z.infer<typeof ImportPesertaBanyakSchema>;
