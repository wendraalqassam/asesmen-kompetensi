// Peta akses per prefix route — dipakai proxy (middleware) dan komponen navigasi.
// Route yang tidak terdaftar di sini berarti publik.
import { adalahAdmin, type Role } from "@/lib/types";

export type { Role };

const SEMUA_ROLE: Role[] = ["super_admin", "admin", "asesor", "pimpinan"];

/**
 * Selalu publik meski berada di bawah prefix terproteksi (mis. "/api") —
 * login/logout HARUS bisa dipanggil tanpa token, jika tidak tidak ada
 * seorang pun yang bisa mendapat token pertamanya (deadlock ayam-telur).
 */
const JALUR_PUBLIK = ["/api/auth/login", "/api/auth/logout"];

/** Urutan penting: prefix paling spesifik dicek lebih dulu. */
export const RUTE_TERPROTEKSI: { prefix: string; roles: Role[] }[] = [
  { prefix: "/dashboard", roles: SEMUA_ROLE },
  { prefix: "/kamus-kompetensi", roles: SEMUA_ROLE },
  { prefix: "/panduan", roles: SEMUA_ROLE },
  { prefix: "/kegiatan", roles: ["admin", "pimpinan"] },
  { prefix: "/penilaian/monitoring", roles: ["admin"] },
  { prefix: "/penilaian", roles: ["asesor"] },
  { prefix: "/tanda-tangan", roles: ["pimpinan"] },
  { prefix: "/master", roles: ["admin"] },
  { prefix: "/pengguna", roles: ["admin"] },
  { prefix: "/pengaturan", roles: ["admin"] },
  { prefix: "/audit", roles: ["admin"] },
  { prefix: "/api", roles: SEMUA_ROLE }, // route handler wajib cek role lebih rinci sendiri
];

export function aturanUntukPath(pathname: string) {
  if (JALUR_PUBLIK.some((p) => pathname === p)) return undefined;
  return RUTE_TERPROTEKSI.find((r) => pathname === r.prefix || pathname.startsWith(r.prefix + "/"));
}

/**
 * admin & super_admin = superuser: dapat mengakses seluruh rute tanpa
 * terdaftar di tiap baris RUTE_TERPROTEKSI. Satu titik keputusan ini dipakai
 * proxy (middleware) dan navigasi, jadi menambah rute baru tidak perlu
 * mengingat menambahkan "admin" di setiap array roles.
 */
export function bolehAkses(role: Role, pathname: string): boolean {
  if (adalahAdmin(role)) return true;
  const aturan = aturanUntukPath(pathname);
  return !aturan || aturan.roles.includes(role);
}
