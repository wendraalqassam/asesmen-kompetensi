import { z } from "zod";

export const TugaskanAsesorSchema = z.object({
  kegiatanPesertaId: z.uuid(),
  metodeId: z.coerce.number().int(),
  asesorId: z.uuid(),
});

export type TugaskanAsesorInput = z.infer<typeof TugaskanAsesorSchema>;
