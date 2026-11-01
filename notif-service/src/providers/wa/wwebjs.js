// Provider non-official via Baileys (@whiskeysockets/baileys) — bicara
// langsung ke protokol WhatsApp Web lewat WebSocket, TANPA menjalankan
// browser (jauh lebih ringan drpd whatsapp-web.js/Puppeteer).
// Sesi login disimpan di WA_SESSION_DIR (volume persisten) agar tidak perlu
// scan ulang tiap restart.
import makeWASocket, { useMultiFileAuthState, DisconnectReason } from "@whiskeysockets/baileys";
import QRCode from "qrcode";
import pino from "pino";

const SESSION_DIR = process.env.WA_SESSION_DIR ?? "./wa-session";

let sock = null;
let qrDataUrl = null;
let status = "terputus"; // terputus | menunggu_scan | tersambung
let sedangMenyiapkan = null;

async function mulaiKoneksi() {
  const { state, saveCreds } = await useMultiFileAuthState(SESSION_DIR);

  sock = makeWASocket({
    auth: state,
    logger: pino({ level: "silent" }),
    browser: ["Seleksi JPT", "Chrome", "1.0"],
  });

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", async (update) => {
    const { connection, qr, lastDisconnect } = update;

    if (qr) {
      qrDataUrl = await QRCode.toDataURL(qr);
      status = "menunggu_scan";
    }

    if (connection === "open") {
      status = "tersambung";
      qrDataUrl = null;
    }

    if (connection === "close") {
      qrDataUrl = null;
      status = "terputus";
      const kodeAlasan = lastDisconnect?.error?.output?.statusCode;
      const harusLoginUlang = kodeAlasan === DisconnectReason.loggedOut;
      sock = null;
      if (!harusLoginUlang) mulaiKoneksi(); // putus krn jaringan dll -> sambung ulang otomatis
    }
  });
}

function pastikanTersiapkan() {
  sedangMenyiapkan ??= mulaiKoneksi().catch((e) => {
    sedangMenyiapkan = null;
    throw e;
  });
  return sedangMenyiapkan;
}

export function wwebjsProvider() {
  return {
    name: "wwebjs",
    async send(to, message) {
      await pastikanTersiapkan();
      if (status !== "tersambung" || !sock) {
        throw new Error("WhatsApp belum tersambung — scan QR di halaman Pengaturan Notifikasi terlebih dahulu");
      }
      const nomor = to.replace(/[^0-9]/g, "");
      await sock.sendMessage(`${nomor}@s.whatsapp.net`, { text: message });
    },
    async status() {
      await pastikanTersiapkan();
      return { provider: "wwebjs", status, qrDataUrl, terhubung: status === "tersambung" };
    },
  };
}
