import { db } from "@/server/db";
import type { SmtpSetting, WaSetting } from "@/features/notifikasi/schema";

const SMTP_DEFAULT: SmtpSetting = { host: "", port: 587, secure: false, user: "", pass: "", from: "" };
const WA_DEFAULT: WaSetting = { provider: "official" };

export async function bacaPengaturanSmtp(): Promise<SmtpSetting> {
  const row = await db.appSetting.findUnique({ where: { key: "smtp_config" } });
  return { ...SMTP_DEFAULT, ...(row?.value as Partial<SmtpSetting> | undefined) };
}

export async function bacaPengaturanWa(): Promise<WaSetting> {
  const row = await db.appSetting.findUnique({ where: { key: "wa_provider" } });
  return { ...WA_DEFAULT, ...(row?.value as Partial<WaSetting> | undefined) };
}

export function daftarNotifikasiTerbaru(limit = 30) {
  return db.notifikasi.findMany({ orderBy: { createdAt: "desc" }, take: limit });
}
