// Verifikasi PASETO v4.public service token yang diterbitkan jpt-app/worker.
import { V4 } from "paseto";

export async function requireServiceToken(req, res, next) {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "service token wajib" });

  try {
    const publicKey = process.env.PASETO_SERVICE_PUBLIC_KEY;
    if (!publicKey) throw new Error("PASETO_SERVICE_PUBLIC_KEY belum di-set");
    // publicKey = string PASERK "k4.public.…" (pasangan dari PASETO_SERVICE_SECRET_KEY di jpt-app)
    await V4.verify(token, publicKey, {
      audience: "notif-service",
      issuer: "jpt-app",
    });
    next();
  } catch {
    res.status(401).json({ error: "service token tidak valid" });
  }
}
