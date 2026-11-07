import { Client } from "minio";

/** Satu bucket (sesuai provisioning infra), diorganisir lewat prefix logis. */
export const BUCKET = process.env.MINIO_BUCKET ?? "jpt-seleksi";

export const PREFIX = {
  imports: "imports",
  exports: "exports",
  dokumenResmi: "dokumen-resmi",
  dokumenPeserta: "dokumen-peserta",
} as const;

export const minio = new Client({
  endPoint: process.env.MINIO_ENDPOINT ?? "localhost",
  port: Number(process.env.MINIO_PORT ?? 9000),
  useSSL: process.env.MINIO_USE_SSL === "true",
  accessKey: process.env.MINIO_ACCESS_KEY ?? "",
  secretKey: process.env.MINIO_SECRET_KEY ?? "",
});

/** Bentuk object key konsisten: "<prefix>/<nama>", mis. objectKey("exports", "rekap-2026.pdf"). */
export function objectKey(prefix: keyof typeof PREFIX, nama: string) {
  return `${PREFIX[prefix]}/${nama}`;
}
