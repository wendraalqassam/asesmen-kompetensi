import { z } from "zod";

// Satu baris = satu sel metode x kompetensi yang TERISI (bobot > 0) — sel
// kosong/tak dikirim = metode itu tidak mencakup kompetensi itu secara
// default (dihapus dari kamus metode_kompetensi).
const BarisBobotDefaultSchema = z.object({
  metodeId: z.coerce.number().int(),
  kompetensiId: z.coerce.number().int(),
  bobot: z.coerce.number().min(0.01, "Bobot minimal lebih dari 0").max(100, "Bobot maksimal 100"),
});

const BarisLevelDefaultSchema = z.object({
  kompetensiId: z.coerce.number().int(),
  levelStandar: z.coerce
    .number()
    .int("Level Standar harus berupa bilangan bulat")
    .min(1, "Level Standar minimal 1")
    .max(5, "Level Standar maksimal 5")
    .nullable(),
});

export const SimpanBobotDefaultSchema = z.object({
  sel: z.array(BarisBobotDefaultSchema),
  level: z.array(BarisLevelDefaultSchema).optional(),
});

export type SimpanBobotDefaultInput = z.infer<typeof SimpanBobotDefaultSchema>;

export const BuatKompetensiSchema = z.object({
  kode: z
    .string()
    .trim()
    .min(1, "Kode wajib diisi")
    .max(20, "Kode maksimal 20 karakter")
    .transform((v) => v.toUpperCase()),
  nama: z.string().trim().min(3, "Nama minimal 3 karakter").max(200),
  kategori: z.enum(["manajerial", "sosial_kultural", "teknis"]),
});

export type BuatKompetensiInput = z.infer<typeof BuatKompetensiSchema>;

const OpsiSkalaNilaiDefaultSchema = z.object({
  id: z.uuid().optional(), // kosong = baris baru
  label: z.string().min(1, "Label wajib diisi").max(200),
  skor: z.coerce.number().min(0, "Skor minimal 0").max(5, "Skor maksimal 5"),
  urutan: z.coerce.number().int(),
});

export const SimpanSkalaNilaiDefaultSchema = z.object({
  nama: z.string().min(1, "Nama skala nilai wajib diisi").max(200),
  opsi: z.array(OpsiSkalaNilaiDefaultSchema).min(1, "Minimal 1 opsi nilai"),
});

export type SimpanSkalaNilaiDefaultInput = z.infer<typeof SimpanSkalaNilaiDefaultSchema>;
