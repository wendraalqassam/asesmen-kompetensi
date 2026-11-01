import { redirect } from "next/navigation";
import { ModeToggle } from "@/components/shared/mode-toggle";
import { SidebarNav } from "@/components/shared/sidebar-nav";
import { TombolKeluar } from "@/features/auth/components/tombol-keluar";
import { sesiAktifView } from "@/features/auth/peran-aktif";
import { daftarKegiatanAsesor } from "@/features/penilaian/queries";
import { penggunaById } from "@/features/pengguna/queries";
import { adalahAdmin } from "@/lib/types";

const LABEL_ROLE = { super_admin: "Super Admin", admin: "Admin", asesor: "Asesor", pimpinan: "Pimpinan" } as const;

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const sesi = await sesiAktifView();
  if (!sesi.id) {
    redirect("/login");
  }
  const role = sesi.role;
  const [kegiatanAsesor, user] = await Promise.all([
    sesi.id ? daftarKegiatanAsesor(sesi.id, role) : [],
    sesi.id ? penggunaById(sesi.id) : null,
  ]);

  const namaUser = user?.nama ?? (adalahAdmin(role) ? "Administrator" : LABEL_ROLE[role]);

  return (
    <div className="flex h-screen w-full overflow-hidden">
      <SidebarNav role={role} kegiatanAsesor={kegiatanAsesor} />

      <div className="flex h-full min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between border-b bg-background px-4">
          <div className="text-sm font-medium text-muted-foreground">
            Assessment Center
            {adalahAdmin(role) && (
              <span className="ml-2 rounded-full bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">
                Admin · akses semua peran
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <div className="flex flex-col items-end leading-none text-right">
              <span className="text-xs text-muted-foreground">Masuk sebagai {LABEL_ROLE[role]}</span>
              <span className="text-sm font-semibold text-foreground mt-1">{namaUser}</span>
            </div>
            <ModeToggle />
            <TombolKeluar />
          </div>
        </header>
        <main className="flex-1 overflow-y-auto bg-background p-6">{children}</main>
      </div>
    </div>
  );
}
