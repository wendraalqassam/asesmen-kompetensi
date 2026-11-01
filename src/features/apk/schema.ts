import { z } from "zod";

export const SkorApkSchema = z.array(
  z.object({
    kompetensiId: z.number().int(),
    skor: z.number().min(0, "Skor minimal 0").max(5, "Skor maksimal 5"),
  }),
);

export type SkorApkInput = z.infer<typeof SkorApkSchema>;

const BarisImportSkorApkSchema = z.object({
  baris: z.coerce.number().int(),
  kegiatanPesertaId: z.string().min(1),
  nip: z.string(),
  skor: SkorApkSchema,
});

export const ImportSkorApkBanyakSchema = z.object({
  baris: z.array(BarisImportSkorApkSchema).min(1, "Pilih minimal 1 baris untuk diimpor").max(1000),
});

export type ImportSkorApkBanyakInput = z.infer<typeof ImportSkorApkBanyakSchema>;

