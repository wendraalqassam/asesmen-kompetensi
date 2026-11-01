import { z } from "zod";

export const SimpanPenilaianSchema = z.object({
  penugasanId: z.uuid(),
  kompetensiId: z.coerce.number().int(),
  evidence: z.string().min(1, "Evidence wajib diisi").max(4000),
  indikator: z.string().min(1, "Indikator wajib diisi").max(500),
  skalaNilaiOpsiId: z.uuid("Pilih salah satu nilai"),
});

export type SimpanPenilaianInput = z.infer<typeof SimpanPenilaianSchema>;
