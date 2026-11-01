import argon2 from "argon2";
import { db } from "@/server/db";
import { BuatPenggunaSchema, ResetPasswordSchema, UbahPenggunaSchema } from "@/features/pengguna/schema";
import type { Role } from "@/lib/types";

/**
 * Buat akun baru — role "admin" hanya boleh dibuat oleh super_admin; admin
 * biasa hanya boleh membuat akun asesor/pimpinan (super_admin sendiri tidak
 * bisa dibuat lewat sini sama sekali, lihat catatan di schema.ts).
 */
export async function buatPengguna(input: unknown, actorId: string, actorRole: Role) {
  const data = BuatPenggunaSchema.parse(input);
  if (data.role === "admin" && actorRole !== "super_admin") {
    throw new Error("Hanya super admin yang dapat membuat akun admin");
  }
  const passwordHash = await argon2.hash(data.password, { type: argon2.argon2id });

  const usernameAda = await db.user.findFirst({
    where: { username: { equals: data.username.trim(), mode: "insensitive" } },
  });
  if (usernameAda) throw new Error("Username ini sudah terdaftar");

  const sudahAda = await db.user.findFirst({
    where: { email: { equals: data.email.trim(), mode: "insensitive" } },
  });
  if (sudahAda) throw new Error("Email ini sudah terdaftar");

  const user = await db.user.create({
    data: {
      nama: data.nama.trim(),
      username: data.username.toLowerCase().trim(),
      email: data.email.toLowerCase().trim(),
      passwordHash,
      role: data.role,
    },
  });

  await db.auditLog.create({
    data: {
      userId: actorId,
      aksi: "pengguna.buat",
      entitas: "users",
      entitasId: user.id,
      detail: { username: user.username, role: data.role },
    },
  });
  return user;
}

/**
 * Ubah nama, username, email, role, atau status pengguna.
 * `actorRole` dipakai utk menjaga proteksi akun super admin & promosi admin.
 */
export async function ubahPengguna(userId: string, input: unknown, actorId: string, actorRole: Role) {
  const data = UbahPenggunaSchema.parse(input);
  const existing = await db.user.findUniqueOrThrow({ where: { id: userId } });

  if (data.isActive !== undefined) {
    if (userId === actorId && !data.isActive) {
      throw new Error("Tidak dapat menonaktifkan akun sendiri yang sedang digunakan");
    }
    if (existing.role === "super_admin" && !data.isActive) {
      throw new Error("Akun super admin tidak dapat dinonaktifkan");
    }
  }

  if (data.role !== undefined) {
    if ((existing.role === "super_admin" || data.role === "super_admin") && actorRole !== "super_admin") {
      throw new Error("Hanya super admin yang dapat mengubah peran akun super admin");
    }
    if (data.role === "admin" && existing.role !== "admin" && actorRole !== "super_admin") {
      throw new Error("Hanya super admin yang dapat mempromosikan pengguna menjadi admin");
    }
  }

  if (data.username !== undefined) {
    const usernameBaru = data.username.toLowerCase().trim();
    const usernameDipakai = await db.user.findFirst({
      where: {
        username: { equals: usernameBaru, mode: "insensitive" },
        id: { not: userId },
      },
    });
    if (usernameDipakai) {
      throw new Error("Username sudah digunakan pengguna lain");
    }
  }

  if (data.email !== undefined) {
    const emailBaru = data.email.toLowerCase().trim();
    const emailDipakai = await db.user.findFirst({
      where: {
        email: { equals: emailBaru, mode: "insensitive" },
        id: { not: userId },
      },
    });
    if (emailDipakai) {
      throw new Error("Email sudah digunakan pengguna lain");
    }
  }

  const dataToUpdate: {
    nama?: string;
    username?: string;
    email?: string;
    role?: Role;
    isActive?: boolean;
  } = {};

  if (data.nama !== undefined) dataToUpdate.nama = data.nama.trim();
  if (data.username !== undefined) dataToUpdate.username = data.username.toLowerCase().trim();
  if (data.email !== undefined) dataToUpdate.email = data.email.toLowerCase().trim();
  if (data.role !== undefined) dataToUpdate.role = data.role;
  if (data.isActive !== undefined) dataToUpdate.isActive = data.isActive;

  const user = await db.user.update({
    where: { id: userId },
    data: dataToUpdate,
  });

  await db.auditLog.create({
    data: { userId: actorId, aksi: "pengguna.ubah", entitas: "users", entitasId: userId, detail: dataToUpdate },
  });
  return user;
}

/**
 * Hapus permanen akun (bukan super_admin) — ditolak bila masih ada data
 * yang bergantung padanya (penilaian, penugasan asesor aktif, atau dokumen
 * yang sudah ditandatangani), supaya jejak audit & data penilaian tidak
 * hilang. Untuk akun yang punya riwayat, nonaktifkan saja lewat `ubahPengguna`.
 */
export async function hapusPengguna(userId: string, actorId: string) {
  if (userId === actorId) {
    throw new Error("Tidak dapat menghapus akun sendiri yang sedang digunakan");
  }

  const user = await db.user.findUniqueOrThrow({ where: { id: userId } });
  if (user.role === "super_admin") {
    throw new Error("Akun super admin tidak dapat dihapus");
  }

  const [penilaian, penugasan, ttd] = await Promise.all([
    db.penilaian.count({ where: { dinilaiOlehId: userId } }),
    db.penugasanAsesor.count({ where: { asesorId: userId } }),
    db.dokumenTtd.count({ where: { ditandatanganiOlehId: userId } }),
  ]);
  if (penilaian > 0) {
    throw new Error("Tidak dapat menghapus: pengguna ini sudah melakukan penilaian");
  }
  if (penugasan > 0) {
    throw new Error("Tidak dapat menghapus: pengguna ini masih memiliki penugasan aktif sebagai asesor");
  }
  if (ttd > 0) {
    throw new Error("Tidak dapat menghapus: pengguna ini sudah menandatangani dokumen");
  }

  await db.user.delete({ where: { id: userId } });
  await db.auditLog.create({
    data: {
      userId: actorId,
      aksi: "pengguna.hapus",
      entitas: "users",
      entitasId: userId,
      detail: { nama: user.nama, username: user.username, email: user.email, role: user.role },
    },
  });
}

export async function resetPasswordPengguna(userId: string, input: unknown, actorId: string) {
  const data = ResetPasswordSchema.parse(input);
  const passwordHash = await argon2.hash(data.password, { type: argon2.argon2id });

  await db.user.update({ where: { id: userId }, data: { passwordHash } });

  await db.auditLog.create({
    data: { userId: actorId, aksi: "pengguna.reset_password", entitas: "users", entitasId: userId },
  });
}
