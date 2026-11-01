import { z } from "zod";

const ROLE = z.enum(["super_admin", "admin", "asesor", "pimpinan"]);
// super_admin sengaja tidak termasuk di sini — akun super_admin hanya boleh
// dibuat lewat bootstrap .env (lihat prisma/seed.ts), tidak lewat form ini.
const ROLE_BISA_DIBUAT = z.enum(["admin", "asesor", "pimpinan"]);
const PASSWORD_MIN = z.string().min(8, "Password minimal 8 karakter");

export const BuatPenggunaSchema = z.object({
  nama: z.string().min(3, "Nama minimal 3 karakter").max(200),
  username: z
    .string()
    .min(3, "Username minimal 3 karakter")
    .max(50, "Username maksimal 50 karakter")
    .regex(/^[a-zA-Z0-9_.-]+$/, "Username hanya boleh huruf, angka, titik, strip, dan underscore"),
  email: z.email("Format email tidak valid"),
  password: PASSWORD_MIN,
  role: ROLE_BISA_DIBUAT,
});

export const UbahPenggunaSchema = z.object({
  nama: z.string().min(3, "Nama minimal 3 karakter").max(200).optional(),
  username: z
    .string()
    .min(3, "Username minimal 3 karakter")
    .max(50, "Username maksimal 50 karakter")
    .regex(/^[a-zA-Z0-9_.-]+$/, "Username hanya boleh huruf, angka, titik, strip, dan underscore")
    .optional(),
  email: z.email("Format email tidak valid").optional(),
  role: ROLE.optional(),
  isActive: z.coerce.boolean().optional(),
});

export const ResetPasswordSchema = z.object({
  password: PASSWORD_MIN,
});
