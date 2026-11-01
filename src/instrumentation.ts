// Dipanggil sekali oleh Next.js tiap kali instance server baru boot (dev
// `next dev` maupun prod `next start`) — TIDAK berjalan saat `next build`.
// Import dinamis di dalam guard nodejs supaya modul Node-only (pg, ioredis,
// minio) tidak ikut ke-bundle ke runtime edge (mis. proxy.ts).
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { cekInfra } = await import("@/server/infra-check");
    await cekInfra();
  }
}
