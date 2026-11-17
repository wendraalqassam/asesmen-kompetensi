import "dotenv/config";
import { minio, BUCKET } from "../src/server/minio";

async function main() {
  console.log(`[minio] Memeriksa keberadaan bucket "${BUCKET}"...`);
  try {
    const exists = await minio.bucketExists(BUCKET);
    if (!exists) {
      await minio.makeBucket(BUCKET);
      console.log(`[minio] Bucket "${BUCKET}" berhasil dibuat.`);
    } else {
      console.log(`[minio] Bucket "${BUCKET}" sudah siap.`);
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes("BucketAlreadyOwnedByYou") || msg.includes("BucketAlreadyExists")) {
      console.log(`[minio] Bucket "${BUCKET}" sudah siap.`);
      return;
    }
    console.error(`[minio] Gagal inisialisasi bucket "${BUCKET}":`, msg);
    process.exit(1);
  }
}

main();
