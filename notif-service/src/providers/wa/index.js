// Adapter WhatsApp — provider dipilih lewat konfigurasi (WA_PROVIDER):
//   'wwebjs'   : non-official via Baileys (WebSocket langsung ke protokol
//                WhatsApp Web, tanpa browser — login scan QR, gratis).
//   'official' : WhatsApp Business Cloud API (token Meta, stabil utk produksi).
// Kontrak provider: { name, send(to, message), status() }

export async function getWaProvider() {
  const provider = process.env.WA_PROVIDER ?? "official";
  if (provider === "wwebjs") {
    const { wwebjsProvider } = await import("./wwebjs.js");
    return wwebjsProvider();
  }
  const { officialProvider } = await import("./official.js");
  return officialProvider();
}
