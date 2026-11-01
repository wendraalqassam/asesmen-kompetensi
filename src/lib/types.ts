// Tipe lintas-lapis yang murni (tanpa dependensi) — boleh diimpor app, features, server.
export type Role = "super_admin" | "admin" | "asesor" | "pimpinan";

/**
 * admin & super_admin punya hak akses admin yang sama (superuser) — bedanya
 * hanya super_admin tidak bisa dihapus/dinonaktifkan lewat Manajemen
 * Pengguna (lihat features/pengguna/service.ts). Satu titik pengecekan ini
 * dipakai di semua Controller yang membatasi aksi "khusus admin".
 */
export function adalahAdmin(role: Role): boolean {
  return role === "admin" || role === "super_admin";
}

/**
 * Hasil generik Server Action (Controller) — dipakai semua fitur agar View
 * menangani sukses/gagal dengan pola seragam, tanpa tiap fitur mendefinisikan
 * bentuknya sendiri.
 */
export type HasilAksi = { ok: true } | { ok: false; error: string };
