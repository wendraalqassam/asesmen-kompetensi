// Notif Service — microservice pengiriman email (SMTP) & WhatsApp.
// Semua endpoint (kecuali /health) wajib PASETO service token dari jpt-app.
import "dotenv/config";
import express from "express";
import { requireServiceToken } from "./middleware/auth.js";
import { sendEmail } from "./providers/smtp.js";
import { getWaProvider } from "./providers/wa/index.js";

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "100kb" }));
app.use((_req, res, next) => {
  res.set({
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Cache-Control": "no-store",
  });
  next();
});

app.get("/health", (_req, res) => res.json({ status: "ok" }));

app.use(requireServiceToken);

app.post("/send/email", async (req, res) => {
  const { to, subject, html } = req.body ?? {};
  if (!to || !subject) return res.status(400).json({ error: "to dan subject wajib" });
  try {
    await sendEmail({ to, subject, html });
    res.json({ status: "terkirim" });
  } catch (err) {
    res.status(502).json({ status: "gagal", error: err.message });
  }
});

app.post("/send/whatsapp", async (req, res) => {
  const { to, message } = req.body ?? {};
  if (!to || !message) return res.status(400).json({ error: "to dan message wajib" });
  try {
    const wa = await getWaProvider();
    await wa.send(to, message);
    res.json({ status: "terkirim", provider: wa.name });
  } catch (err) {
    res.status(502).json({ status: "gagal", error: err.message });
  }
});

// Status koneksi provider WA aktif; utk wwebjs juga mengembalikan QR login
app.get("/wa/status", async (_req, res) => {
  const wa = await getWaProvider();
  res.json(await wa.status());
});

const port = Number(process.env.PORT ?? 4000);
app.listen(port, () => console.log(`notif-service berjalan di :${port}`));
