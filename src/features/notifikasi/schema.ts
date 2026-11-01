import { z } from "zod";

export const SmtpSettingSchema = z.object({
  host: z.string().min(1, "Host wajib diisi"),
  port: z.coerce.number().int().min(1).max(65535),
  secure: z.coerce.boolean(),
  user: z.string().optional(),
  pass: z.string().optional(),
  from: z.string().min(1, "Alamat pengirim wajib diisi"),
});

export const WaSettingSchema = z.object({
  provider: z.enum(["official", "wwebjs"]),
});

export const KirimUjiSchema = z.object({
  penerima: z.string().min(3, "Tujuan wajib diisi"),
});

export type SmtpSetting = z.infer<typeof SmtpSettingSchema>;
export type WaSetting = z.infer<typeof WaSettingSchema>;
