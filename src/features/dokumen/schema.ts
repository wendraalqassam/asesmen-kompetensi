import { z } from "zod";

export const TandaTanganiSchema = z.object({
  password: z.string().min(1, "Password wajib diisi untuk konfirmasi tanda tangan"),
  catatan: z.string().max(500).optional(),
});
