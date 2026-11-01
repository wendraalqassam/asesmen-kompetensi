import { z } from "zod";

export const BuatKegiatanSchema = z
  .object({
    judul: z.string().min(3, "Judul minimal 3 karakter").max(200),
    tujuan: z.string().max(500).optional(),
    tanggalMulai: z.coerce.date().optional(),
    tanggalSelesai: z.coerce.date().optional(),
  })
  .refine(
    (data) => {
      if (data.tanggalMulai && data.tanggalSelesai) {
        return data.tanggalSelesai >= data.tanggalMulai;
      }
      return true;
    },
    {
      message: "Tanggal selesai tidak boleh lebih awal dari tanggal mulai",
      path: ["tanggalSelesai"],
    },
  );

export type BuatKegiatanInput = z.infer<typeof BuatKegiatanSchema>;
