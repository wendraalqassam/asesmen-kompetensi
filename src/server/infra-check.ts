// Pemeriksaan konektivitas infra saat server pertama kali boot (dipanggil
// dari instrumentation.ts). Cuma diagnostik — hasil dicetak ke console,
// TIDAK menghentikan proses walau ada yang gagal (server tetap jalan; kalau
// gagal DB/Redis/MinIO, halaman yang bergantung padanya akan error sendiri
// belakangan, konsisten dgn pola graceful-degrade yang sudah ada di
// server/sesi-refresh.ts & features/notifikasi/service.ts).
import { db } from "@/server/db";
import { redis } from "@/server/redis";
import { minio, BUCKET } from "@/server/minio";

const TIMEOUT_MS = 5000;

function denganTimeout<T>(promise: Promise<T>): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error(`timeout ${TIMEOUT_MS}ms`)), TIMEOUT_MS)),
  ]);
}

function pesanError(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

interface HasilCek {
  nama: string;
  ok: boolean;
  detail: string;
  /** Wajib utk app berfungsi (DB/Redis/MinIO) vs opsional (notif-service — email/WA saja). */
  wajib: boolean;
}

async function cekDb(): Promise<HasilCek> {
  const mulai = Date.now();
  try {
    await denganTimeout(db.$queryRaw`SELECT 1`);
    return { nama: "Database", ok: true, detail: `terhubung (${Date.now() - mulai}ms)`, wajib: true };
  } catch (err) {
    return { nama: "Database", ok: false, detail: pesanError(err), wajib: true };
  }
}

async function cekRedis(): Promise<HasilCek> {
  const mulai = Date.now();
  try {
    await denganTimeout(redis.ping());
    return { nama: "Redis", ok: true, detail: `terhubung (${Date.now() - mulai}ms)`, wajib: true };
  } catch (err) {
    return { nama: "Redis", ok: false, detail: pesanError(err), wajib: true };
  }
}

async function cekMinio(): Promise<HasilCek> {
  const mulai = Date.now();
  try {
    const ada = await denganTimeout(minio.bucketExists(BUCKET));
    if (!ada) {
      await denganTimeout(minio.makeBucket(BUCKET));
      return { nama: "MinIO", ok: true, detail: `terhubung, bucket "${BUCKET}" dibuat otomatis (${Date.now() - mulai}ms)`, wajib: true };
    }
    return { nama: "MinIO", ok: true, detail: `terhubung, bucket "${BUCKET}" ada (${Date.now() - mulai}ms)`, wajib: true };
  } catch (err) {
    return { nama: "MinIO", ok: false, detail: pesanError(err), wajib: true };
  }
}

async function cekNotifService(): Promise<HasilCek> {
  const url = process.env.NOTIF_SERVICE_URL ?? "http://localhost:4000";
  const mulai = Date.now();
  try {
    const res = await fetch(`${url}/health`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) return { nama: "notif-service", ok: false, detail: `HTTP ${res.status} dari ${url}`, wajib: false };
    return { nama: "notif-service", ok: true, detail: `terhubung (${Date.now() - mulai}ms)`, wajib: false };
  } catch (err) {
    return { nama: "notif-service", ok: false, detail: `${pesanError(err)} (${url})`, wajib: false };
  }
}

/** Cek DB, Redis, MinIO, notif-service sekaligus saat startup — cetak ringkasan, tidak menghentikan proses. */
export async function cekInfra(): Promise<void> {
  console.log("[infra] Memeriksa koneksi ke Database, Redis, MinIO, dan notif-service...");
  const hasil = await Promise.all([cekDb(), cekRedis(), cekMinio(), cekNotifService()]);

  for (const h of hasil) {
    const ikon = h.ok ? "✅" : h.wajib ? "❌" : "⚠️";
    console.log(`[infra] ${ikon} ${h.nama.padEnd(14)} ${h.detail}`);
  }

  const gagalWajib = hasil.filter((h) => !h.ok && h.wajib);
  if (gagalWajib.length > 0) {
    console.warn(
      `[infra] PERINGATAN: ${gagalWajib.map((h) => h.nama).join(", ")} tidak terjangkau saat startup. ` +
        "Halaman yang bergantung pada servis ini akan error sampai koneksinya pulih. Server tetap dijalankan.",
    );
  }
  const gagalOpsional = hasil.filter((h) => !h.ok && !h.wajib);
  if (gagalOpsional.length > 0) {
    console.warn(
      `[infra] Info: ${gagalOpsional.map((h) => h.nama).join(", ")} tidak terjangkau — fitur terkait ` +
        "(email/WhatsApp) tidak akan berfungsi sampai servis ini tersedia, tapi tidak memengaruhi fitur lain.",
    );
  }
}
