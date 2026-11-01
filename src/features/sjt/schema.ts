import { z } from "zod";

export const SkorSjtSchema = z.array(
  z.object({
    kompetensiId: z.number().int(),
    skor: z.number().min(0, "Skor minimal 0").max(5, "Skor maksimal 5"),
  }),
);

export type SkorSjtInput = z.infer<typeof SkorSjtSchema>;

const BarisImportSkorSjtSchema = z.object({
  baris: z.coerce.number().int(),
  kegiatanPesertaId: z.string().min(1),
  nip: z.string(),
  skor: SkorSjtSchema,
});

export const ImportSkorSjtBanyakSchema = z.object({
  baris: z.array(BarisImportSkorSjtSchema).min(1, "Pilih minimal 1 baris untuk diimpor").max(1000),
});

export type ImportSkorSjtBanyakInput = z.infer<typeof ImportSkorSjtBanyakSchema>;
