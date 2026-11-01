import { z } from "zod";

export const UbahKamusKompetensiSchema = z.object({
  nama: z.string().min(2, "Nama kompetensi minimal 2 karakter"),
  kode: z.string().min(1, "Kode wajib diisi").max(20),
  kategori: z.enum(["manajerial", "sosial_kultural", "teknis"]),
  definisi: z.string().optional().default(""),
  levels: z.array(
    z.object({
      level: z.number().int().min(1).max(5),
      namaLevel: z.string().optional().default(""),
      deskripsi: z.string().optional().default(""),
      indikator: z.array(z.string()).optional().default([]),
    }),
  ),
});

export type UbahKamusKompetensiInput = z.infer<typeof UbahKamusKompetensiSchema>;

