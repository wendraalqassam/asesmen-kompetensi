/**
 * Gabungkan searchParams URL saat ini dengan override, hasilkan query string
 * baru (selalu diawali "?", walau isinya kosong). Dipakai halaman Server
 * Component (paginasi/sort/filter via Link biasa, bukan client state) supaya
 * param lain (mis. urutkan/cari) tetap ada saat cuma ganti halaman, dst.
 * Override bernilai undefined/"" menghapus param itu dari hasil.
 *
 * href="" (bukan "?") secara URL-resolution berarti "URL saat ini apa
 * adanya, termasuk query string yang sedang aktif" — bukan "kosongkan
 * query". Kalau semua param kebetulan terhapus (mis. klik filter "Semua"
 * saat tak ada pencarian/sort aktif lain), hasilnya jadi href="" yang
 * diam-diam TIDAK menghapus query lama di address bar. "?" (query kosong
 * eksplisit) resolve ke path yang sama TANPA query, jadi selalu dipakai.
 */
export function ubahQuery(
  searchParams: Record<string, string | undefined>,
  override: Record<string, string | number | undefined>,
): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...searchParams, ...override })) {
    if (v !== undefined && v !== "") params.set(k, String(v));
  }
  return `?${params.toString()}`;
}
