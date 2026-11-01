"use server";

import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { adalahAdmin, type HasilAksi } from "@/lib/types";
import { sesiAktif } from "@/server/sesi";
import { kirimUjiEmail, kirimUjiWhatsapp, simpanPengaturanSmtp, simpanPengaturanWa } from "@/features/notifikasi/service";

async function pastikanAdmin(): Promise<{ ok: true; actorId: string } | { ok: false; error: string }> {
  const { id, role } = await sesiAktif();
  if (!adalahAdmin(role) || !id) return { ok: false, error: "Hanya admin yang dapat mengubah pengaturan notifikasi" };
  return { ok: true, actorId: id };
}

function pesanError(err: unknown, fallback: string) {
  if (err instanceof ZodError) return err.issues[0]?.message ?? fallback;
  if (err instanceof Error) return err.message;
  return fallback;
}

export async function simpanPengaturanSmtpAction(formData: FormData): Promise<HasilAksi> {
  const sesi = await pastikanAdmin();
  if (!sesi.ok) return sesi;
  try {
    await simpanPengaturanSmtp(
      {
        host: formData.get("host"),
        port: formData.get("port"),
        secure: formData.get("secure") === "on",
        user: formData.get("user"),
        pass: formData.get("pass"),
        from: formData.get("from"),
      },
      sesi.actorId,
    );
  } catch (err) {
    return { ok: false, error: pesanError(err, "Gagal menyimpan pengaturan SMTP") };
  }
  revalidatePath("/pengaturan/notifikasi");
  return { ok: true };
}

export async function simpanPengaturanWaAction(provider: string): Promise<HasilAksi> {
  const sesi = await pastikanAdmin();
  if (!sesi.ok) return sesi;
  try {
    await simpanPengaturanWa({ provider }, sesi.actorId);
  } catch (err) {
    return { ok: false, error: pesanError(err, "Gagal menyimpan pengaturan WhatsApp") };
  }
  revalidatePath("/pengaturan/notifikasi");
  return { ok: true };
}

export async function kirimUjiEmailAction(formData: FormData): Promise<HasilAksi> {
  const sesi = await pastikanAdmin();
  if (!sesi.ok) return sesi;
  const penerima = String(formData.get("penerima") ?? "");
  if (!penerima) return { ok: false, error: "Alamat email tujuan wajib diisi" };

  const hasil = await kirimUjiEmail(penerima);
  return hasil.ok ? { ok: true } : { ok: false, error: hasil.error ?? "Gagal mengirim" };
}

export async function kirimUjiWhatsappAction(formData: FormData): Promise<HasilAksi> {
  const sesi = await pastikanAdmin();
  if (!sesi.ok) return sesi;
  const penerima = String(formData.get("penerima") ?? "");
  if (!penerima) return { ok: false, error: "Nomor WhatsApp tujuan wajib diisi" };

  const hasil = await kirimUjiWhatsapp(penerima);
  return hasil.ok ? { ok: true } : { ok: false, error: hasil.error ?? "Gagal mengirim" };
}
