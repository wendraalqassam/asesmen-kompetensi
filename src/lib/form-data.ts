/**
 * Ubah FormData jadi objek biasa untuk divalidasi Zod. String kosong
 * dianggap tidak diisi (undefined) supaya field .optional() bekerja wajar
 * dari input HTML yang dikosongkan pengguna, bukan tervalidasi sebagai "".
 */
export function formDataKeObjek(data: FormData): Record<string, string | undefined> {
  const hasil: Record<string, string | undefined> = {};
  for (const [key, value] of data.entries()) {
    if (typeof value !== "string") continue;
    hasil[key] = value.trim() === "" ? undefined : value;
  }
  return hasil;
}
