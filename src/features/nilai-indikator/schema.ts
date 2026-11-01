import { z } from "zod";

const OpsiSchema = z.object({
  id: z.uuid().optional(), // kosong = baris baru
  label: z.string().min(1, "Label wajib diisi").max(200),
  skor: z.coerce.number().min(0, "Skor minimal 0").max(5, "Skor maksimal 5"),
  urutan: z.coerce.number().int(),
});

export const SimpanSkalaNilaiSchema = z.object({
  nama: z.string().min(1, "Nama skala nilai wajib diisi").max(200),
  opsi: z.array(OpsiSchema).min(1, "Minimal 1 opsi nilai"),
  kompetensiIds: z.array(z.coerce.number().int()).min(1, "Pilih minimal 1 kompetensi"),
});

export type SimpanSkalaNilaiInput = z.infer<typeof SimpanSkalaNilaiSchema>;
