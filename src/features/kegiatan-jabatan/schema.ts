import { z } from "zod";

export const BuatKegiatanJabatanSchema = z.object({
  namaJabatan: z.string().min(3, "Nama jabatan minimal 3 karakter").max(200),
  levelStandar: z.coerce.number().int().min(1, "Level minimal 1").max(5, "Level maksimal 5").nullable().optional(),
});

export const InputBuatKegiatanJabatanSchema = z.union([
  z.object({
    daftarNamaJabatan: z
      .array(z.string().trim().min(3, "Nama jabatan minimal 3 karakter").max(200))
      .min(1, "Minimal isi 1 nama target jabatan"),
    levelStandar: z.coerce.number().int().min(1, "Level minimal 1").max(5, "Level maksimal 5").nullable().optional(),
  }),
  z.object({
    namaJabatan: z
      .array(z.string().trim().min(3, "Nama jabatan minimal 3 karakter").max(200))
      .min(1, "Minimal isi 1 nama target jabatan"),
    levelStandar: z.coerce.number().int().min(1, "Level minimal 1").max(5, "Level maksimal 5").nullable().optional(),
  }),
  z.object({
    namaJabatan: z.string().trim().min(3, "Nama jabatan minimal 3 karakter").max(200),
    levelStandar: z.coerce.number().int().min(1, "Level minimal 1").max(5, "Level maksimal 5").nullable().optional(),
  }),
]);

export type BuatKegiatanJabatanInput = z.infer<typeof InputBuatKegiatanJabatanSchema>;

// Field sama dgn BuatKegiatanJabatanSchema — dipisah namanya biar jelas di
// pemanggil (buat vs edit), bukan krn beda validasi.
export const EditKegiatanJabatanSchema = BuatKegiatanJabatanSchema;

export type EditKegiatanJabatanInput = z.infer<typeof EditKegiatanJabatanSchema>;

// Cuma daftar metode yang dipakai Target Jabatan ini — TIDAK ada bobot di
// sini lagi (bobot pindah ke tiap sel metode x kompetensi, lihat
// SimpanMetodeKompetensiSchema di bawah).
export const SimpanMetodeSchema = z.object({
  metodeIds: z.array(z.coerce.number().int()),
});

export type SimpanMetodeInput = z.infer<typeof SimpanMetodeSchema>;

export const SimpanKompetensiSimulasiSchema = z.object({
  kompetensiIds: z.array(z.coerce.number().int()).min(1, "Pilih minimal 1 kompetensi"),
});

export type SimpanKompetensiSimulasiInput = z.infer<typeof SimpanKompetensiSimulasiSchema>;

// Satu baris = satu sel metode x kompetensi yang TERISI (bobot > 0) — sel
// kosong/nol cukup TIDAK dikirim sama sekali (bukan dikirim dgn bobot 0),
// replace-all di service ini yang menentukan cakupan akhir. Total bobot per
// kompetensi TIDAK divalidasi flat di sini — satu kompetensi lazimnya tidak
// dicakup semua metode sekaligus (mis. Analisa Kasus & LGD saling
// menggantikan), jadi jumlah yg harus tepat 100% dihitung PER KOMPETENSI
// (lihat totalBobotPerKompetensi di features/skoring/hitung.ts), dicek ulang
// & diblokir saat finalisasi (features/hasil/service.ts), bukan di sini.
const BarisSelMetodeKompetensiSchema = z.object({
  metodeId: z.coerce.number().int(),
  kompetensiId: z.coerce.number().int(),
  bobot: z.coerce.number().min(0.01, "Bobot minimal lebih dari 0").max(100, "Bobot maksimal 100"),
});

export const SimpanMetodeKompetensiSchema = z.object({
  sel: z.array(BarisSelMetodeKompetensiSchema),
});

export type SimpanMetodeKompetensiInput = z.infer<typeof SimpanMetodeKompetensiSchema>;

// Level Standar PER kompetensi (bisa berbeda antar kompetensi dalam satu
// Target Jabatan yang sama) — lihat KegiatanJabatanKompetensi.levelStandar.
export const SimpanLevelStandarKompetensiSchema = z.object({
  sel: z.array(
    z.object({
      kompetensiId: z.coerce.number().int(),
      levelStandar: z.coerce.number().int().min(1, "Level minimal 1").max(5, "Level maksimal 5"),
    }),
  ),
});

export type SimpanLevelStandarKompetensiInput = z.infer<typeof SimpanLevelStandarKompetensiSchema>;
