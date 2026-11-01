import { db } from "@/server/db";
import { issueServiceToken } from "@/server/paseto";
import { SmtpSettingSchema, WaSettingSchema } from "@/features/notifikasi/schema";

export async function simpanPengaturanSmtp(input: unknown, actorId: string) {
  const data = SmtpSettingSchema.parse(input);
  await db.appSetting.upsert({
    where: { key: "smtp_config" },
    update: { value: data, updatedById: actorId },
    create: { key: "smtp_config", value: data, updatedById: actorId },
  });
  await db.auditLog.create({
    data: { userId: actorId, aksi: "notifikasi.smtp.simpan", entitas: "app_setting", entitasId: "smtp_config" },
  });
}

export async function simpanPengaturanWa(input: unknown, actorId: string) {
  const data = WaSettingSchema.parse(input);
  await db.appSetting.upsert({
    where: { key: "wa_provider" },
    update: { value: data, updatedById: actorId },
    create: { key: "wa_provider", value: data, updatedById: actorId },
  });
  await db.auditLog.create({
    data: { userId: actorId, aksi: "notifikasi.wa.simpan", entitas: "app_setting", entitasId: "wa_provider" },
  });
}

const NOTIF_SERVICE_URL = process.env.NOTIF_SERVICE_URL ?? "http://localhost:4000";

/**
 * Client wrapper: catat baris notifikasi (antrian/audit), panggil notif-service
 * dgn PASETO service token, lalu perbarui status berdasar respons. Konfigurasi
 * SMTP/WA aktual dibaca notif-service dari env-nya sendiri (lihat notif-service/.env);
 * kolom di sini hanya menyimpan preferensi tampilan admin & riwayat kirim.
 */
export async function kirimNotifikasi(
  kanal: "email" | "whatsapp",
  penerima: string,
  template: string,
  isi: Record<string, string>,
) {
  const row = await db.notifikasi.create({ data: { kanal, penerima, template, isi, status: "antri" } });

  try {
    const token = await issueServiceToken("notif-service");
    const endpoint = kanal === "email" ? "/send/email" : "/send/whatsapp";
    const body =
      kanal === "email"
        ? { to: penerima, subject: String(isi.subject ?? template), html: String(isi.html ?? "") }
        : { to: penerima, message: String(isi.message ?? "") };

    const res = await fetch(`${NOTIF_SERVICE_URL}${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
    const hasil = (await res.json()) as { status?: string; provider?: string; error?: string };

    await db.notifikasi.update({
      where: { id: row.id },
      data: {
        status: res.ok ? "terkirim" : "gagal",
        provider: hasil.provider ?? (kanal === "email" ? "smtp" : undefined),
        error: res.ok ? null : (hasil.error ?? `HTTP ${res.status}`),
        dikirimAt: res.ok ? new Date() : null,
      },
    });
    return { ok: res.ok, error: res.ok ? undefined : hasil.error };
  } catch (err) {
    const pesan = err instanceof Error ? err.message : "notif-service tidak dapat dihubungi";
    await db.notifikasi.update({ where: { id: row.id }, data: { status: "gagal", error: pesan } });
    return { ok: false, error: pesan };
  }
}

export function kirimUjiEmail(penerima: string) {
  return kirimNotifikasi("email", penerima, "uji_coba", {
    subject: "Uji Coba Notifikasi — Penilaian Kompetensi",
    html: "<p>Ini email uji coba dikirim dari halaman <b>Pengaturan Notifikasi</b> aplikasi Penilaian Kompetensi.</p>",
  });
}

export function kirimUjiWhatsapp(penerima: string) {
  return kirimNotifikasi("whatsapp", penerima, "uji_coba", {
    message: "Ini pesan uji coba dari halaman Pengaturan Notifikasi aplikasi Penilaian Kompetensi.",
  });
}

export interface StatusWa {
  provider: string;
  status?: "terputus" | "menunggu_scan" | "tersambung";
  qrDataUrl?: string | null;
  terhubung?: boolean;
  configured?: boolean;
  error?: string;
}

/** Status provider WA aktif di notif-service — utk provider "wwebjs" juga berisi QR login. */
export async function statusWhatsapp(): Promise<StatusWa> {
  try {
    const token = await issueServiceToken("notif-service");
    const res = await fetch(`${NOTIF_SERVICE_URL}/wa/status`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return { provider: "?", error: `notif-service HTTP ${res.status}` };
    return (await res.json()) as StatusWa;
  } catch (err) {
    return { provider: "?", error: err instanceof Error ? err.message : "notif-service tidak dapat dihubungi" };
  }
}
