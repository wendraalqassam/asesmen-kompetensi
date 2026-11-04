"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  ChevronDown,
  ClipboardCheck,
  ClipboardList,
  FileSignature,
  HelpCircle,
  Landmark,
  LayoutDashboard,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  ScrollText,
  Settings2,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { adalahAdmin, type Role } from "@/lib/types";

interface ItemNav {
  href: string;
  label: string;
  icon: LucideIcon;
  adminOnly?: boolean;
}

interface GrupNav {
  /** "umum" tampil untuk semua role tanpa judul grup. */
  role: Role | "umum";
  label: string;
  items: ItemNav[];
}

export interface ItemKegiatanAsesorNav {
  id: string;
  judul: string;
  totalTugas?: number;
}

// Didefinisikan di sisi client karena komponen ikon (fungsi) tidak bisa
// diserialisasi dari server component. Dikelompokkan per role agar admin
// (superuser, lihat server/rbac.ts) dapat menavigasi & menguji alur setiap
// peran dari satu dashboard; role lain hanya melihat grupnya sendiri.
//
// Urutan grup (admin → asesor → pimpinan) mengikuti urutan role di
// UserRole (prisma/schema.prisma) & SEMUA_ROLE (server/rbac.ts).
const GRUP_MENU: GrupNav[] = [
  {
    role: "umum",
    label: "Umum",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/kamus-kompetensi", label: "Kamus Kompetensi", icon: BookOpen },
      { href: "/panduan", label: "Panduan", icon: HelpCircle },
    ],
  },
  {
    role: "admin",
    label: "Admin",
    items: [
      { href: "/kegiatan", label: "Kegiatan Asesmen", icon: ClipboardList },
      { href: "/master", label: "Master Data", icon: Settings2 },
      { href: "/pengguna", label: "Manajemen Pengguna", icon: UserCog },
      { href: "/pengaturan/tema", label: "Tampilan", icon: Palette },
      { href: "/pengaturan/notifikasi", label: "Notifikasi", icon: Bell },
      { href: "/audit", label: "Audit Log", icon: ScrollText },
    ],
  },
  {
    role: "asesor",
    label: "Asesmen",
    items: [
      { href: "/penilaian", label: "Penilaian Saya", icon: Users },
      { href: "/penilaian/livescore", label: "Rekap Live Score", icon: BarChart3 },
      { href: "/penilaian/monitoring", label: "Monitoring Input Asesor", icon: ClipboardCheck, adminOnly: true },
    ],
  },
  {
    role: "pimpinan",
    label: "Pimpinan",
    items: [{ href: "/tanda-tangan", label: "Tanda Tangan", icon: FileSignature }],
  },
];

function grupUntukRole(role: Role): GrupNav[] {
  const isAdmin = adalahAdmin(role);
  const grup = isAdmin ? GRUP_MENU : GRUP_MENU.filter((g) => g.role === "umum" || g.role === role);
  return grup.map((g) => ({
    ...g,
    items: g.items.filter((i) => !i.adminOnly || isAdmin),
  }));
}

export function SidebarNav({
  role,
  kegiatanAsesor = [],
}: {
  role: Role;
  kegiatanAsesor?: ItemKegiatanAsesorNav[];
}) {
  const pathname = usePathname();
  const daftarGrup = grupUntukRole(role);
  const [collapsed, setCollapsed] = useState(false);
  const [treeOpen, setTreeOpen] = useState(false);
  const [treeLivescoreOpen, setTreeLivescoreOpen] = useState(false);
  const [treeMonitoringOpen, setTreeMonitoringOpen] = useState(false);

  function toggleCollapsed() {
    setCollapsed((prev) => !prev);
  }

  // href aktif = yang paling SPESIFIK (terpanjang) di antara semua item yang
  // cocok dgn pathname saat ini — supaya dua item bertumpuk prefix (mis.
  // "/penilaian" & "/penilaian/livescore") tidak sama-sama menyala saat
  // berada di rute anak.
  const semuaHref = [
    ...daftarGrup.flatMap((g) => g.items.map((i) => i.href)),
    ...kegiatanAsesor.map((k) => `/penilaian/kegiatan/${k.id}`),
    ...kegiatanAsesor.map((k) => `/penilaian/livescore/kegiatan/${k.id}`),
    ...kegiatanAsesor.map((k) => `/penilaian/monitoring/kegiatan/${k.id}`),
  ];
  const hrefAktif = semuaHref
    .filter((href) => pathname === href || pathname.startsWith(href + "/"))
    .sort((a, b) => b.length - a.length)[0];

  return (
    <aside
      className={cn(
        "hidden h-full shrink-0 flex-col overflow-y-auto overflow-x-hidden border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 ease-in-out md:flex",
        collapsed ? "w-16" : "w-60",
      )}
    >
      <div
        className={cn(
          "flex h-14 shrink-0 items-center border-b border-sidebar-border",
          collapsed ? "justify-center px-2" : "justify-between px-4",
        )}
      >
        {!collapsed && (
          <div className="flex min-w-0 items-center gap-2">
            <Landmark className="size-5 shrink-0 text-sidebar-primary" />
            <div className="min-w-0 leading-tight">
              <div className="truncate text-sm font-semibold">Penilaian Kompetensi</div>
              <div className="truncate text-xs text-sidebar-foreground/60">Assessment Center</div>
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={toggleCollapsed}
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-md text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground cursor-pointer"
          title={collapsed ? "Perluas Sidebar" : "Ciutkan Sidebar"}
          aria-label={collapsed ? "Perluas Sidebar" : "Ciutkan Sidebar"}
        >
          {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
        </button>
      </div>

      <nav className={cn("flex flex-1 flex-col", collapsed ? "gap-4 px-2.5 py-4" : "gap-3 p-2")}>
        {daftarGrup.map((grup) => (
          <div key={grup.label}>
            {grup.role !== "umum" &&
              (collapsed ? (
                <div
                  className="mx-2 mb-3 border-t border-sidebar-border/60"
                  title={grup.label}
                />
              ) : (
                <div className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/50">
                  {grup.label}
                </div>
              ))}
            <div className={cn("flex flex-col", collapsed ? "gap-2.5" : "gap-1")}>
              {grup.items.map(({ href, label, icon: Icon }) => {
                const aktif = href === hrefAktif;

                // Khusus menu "Penilaian Saya", tampilkan tree Kegiatan di bawahnya jika ada tugas
                if (href === "/penilaian") {
                  const isParentActive =
                    pathname === "/penilaian" ||
                    (pathname.startsWith("/penilaian") &&
                      !pathname.startsWith("/penilaian/livescore") &&
                      !pathname.startsWith("/penilaian/monitoring"));

                  if (collapsed) {
                    return (
                      <Link
                        key={href}
                        href={kegiatanAsesor.length === 1 ? `/penilaian/kegiatan/${kegiatanAsesor[0].id}` : "/penilaian"}
                        title={label}
                        className={cn(
                          "flex h-10 w-full items-center justify-center rounded-md text-sm transition-colors",
                          isParentActive
                            ? "bg-sidebar-primary text-sidebar-primary-foreground font-medium"
                            : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                        )}
                      >
                        <Icon className="size-4 shrink-0" />
                      </Link>
                    );
                  }

                  return (
                    <div key={href} className="flex flex-col gap-1">
                      <div
                        className={cn(
                          "group flex items-center justify-between rounded-md text-sm transition-colors",
                          isParentActive && !hrefAktif?.startsWith("/penilaian/kegiatan/")
                            ? "bg-sidebar-primary text-sidebar-primary-foreground font-medium"
                            : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                        )}
                      >
                        <Link
                          href={kegiatanAsesor.length === 1 ? `/penilaian/kegiatan/${kegiatanAsesor[0].id}` : "/penilaian"}
                          className="flex flex-1 items-center gap-3 px-3 py-2"
                        >
                          <Icon className="size-4 shrink-0" />
                          <span className="truncate">{label}</span>
                        </Link>
                        {kegiatanAsesor.length > 0 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setTreeOpen((prev) => !prev);
                            }}
                            className="mr-1.5 rounded p-1 hover:bg-sidebar-accent/50 text-sidebar-foreground/60 transition-transform cursor-pointer"
                            title={treeOpen ? "Ciutkan Kegiatan" : "Buka Kegiatan"}
                          >
                            <ChevronDown
                              className={cn("size-3.5 transition-transform duration-200", !treeOpen && "-rotate-90")}
                            />
                          </button>
                        )}
                      </div>

                      {treeOpen && kegiatanAsesor.length > 0 && (
                        <div className="ml-4 flex flex-col gap-0.5 border-l border-sidebar-border/60 pl-2">
                          {kegiatanAsesor.map((k) => {
                            const itemHref = `/penilaian/kegiatan/${k.id}`;
                            const itemAktif = pathname === itemHref || pathname.startsWith(itemHref + "/");
                            return (
                              <Link
                                key={k.id}
                                href={itemHref}
                                className={cn(
                                  "flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs transition-colors",
                                  itemAktif
                                    ? "bg-sidebar-primary text-sidebar-primary-foreground font-medium"
                                    : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                                )}
                                title={k.judul}
                              >
                                <Calendar className="size-3.5 shrink-0 opacity-70" />
                                <span className="truncate">{k.judul}</span>
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                }

                // Khusus menu "Rekap Live Score", tampilkan tree Kegiatan di bawahnya jika ada tugas
                if (href === "/penilaian/livescore") {
                  const isParentActive =
                    pathname === "/penilaian/livescore" ||
                    pathname.startsWith("/penilaian/livescore");

                  if (collapsed) {
                    return (
                      <Link
                        key={href}
                        href={
                          kegiatanAsesor.length === 1
                            ? `/penilaian/livescore/kegiatan/${kegiatanAsesor[0].id}`
                            : "/penilaian/livescore"
                        }
                        title={label}
                        className={cn(
                          "flex h-10 w-full items-center justify-center rounded-md text-sm transition-colors",
                          isParentActive
                            ? "bg-sidebar-primary text-sidebar-primary-foreground font-medium"
                            : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                        )}
                      >
                        <Icon className="size-4 shrink-0" />
                      </Link>
                    );
                  }

                  return (
                    <div key={href} className="flex flex-col gap-1">
                      <div
                        className={cn(
                          "group flex items-center justify-between rounded-md text-sm transition-colors",
                          isParentActive && !hrefAktif?.startsWith("/penilaian/livescore/kegiatan/")
                            ? "bg-sidebar-primary text-sidebar-primary-foreground font-medium"
                            : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                        )}
                      >
                        <Link
                          href={
                            kegiatanAsesor.length === 1
                              ? `/penilaian/livescore/kegiatan/${kegiatanAsesor[0].id}`
                              : "/penilaian/livescore"
                          }
                          className="flex flex-1 items-center gap-3 px-3 py-2"
                        >
                          <Icon className="size-4 shrink-0" />
                          <span className="truncate">{label}</span>
                        </Link>
                        {kegiatanAsesor.length > 0 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setTreeLivescoreOpen((prev) => !prev);
                            }}
                            className="mr-1.5 rounded p-1 hover:bg-sidebar-accent/50 text-sidebar-foreground/60 transition-transform cursor-pointer"
                            title={treeLivescoreOpen ? "Ciutkan Kegiatan" : "Buka Kegiatan"}
                          >
                            <ChevronDown
                              className={cn(
                                "size-3.5 transition-transform duration-200",
                                !treeLivescoreOpen && "-rotate-90",
                              )}
                            />
                          </button>
                        )}
                      </div>

                      {treeLivescoreOpen && kegiatanAsesor.length > 0 && (
                        <div className="ml-4 flex flex-col gap-0.5 border-l border-sidebar-border/60 pl-2">
                          {kegiatanAsesor.map((k) => {
                            const itemHref = `/penilaian/livescore/kegiatan/${k.id}`;
                            const itemAktif = pathname === itemHref || pathname.startsWith(itemHref + "/");
                            return (
                              <Link
                                key={k.id}
                                href={itemHref}
                                className={cn(
                                  "flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs transition-colors",
                                  itemAktif
                                    ? "bg-sidebar-primary text-sidebar-primary-foreground font-medium"
                                    : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                                )}
                                title={k.judul}
                              >
                                <Calendar className="size-3.5 shrink-0 opacity-70" />
                                <span className="truncate">{k.judul}</span>
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                }

                // Khusus menu "Monitoring Input Asesor", tampilkan tree Kegiatan di bawahnya
                if (href === "/penilaian/monitoring") {
                  const isParentActive =
                    pathname === "/penilaian/monitoring" ||
                    pathname.startsWith("/penilaian/monitoring");

                  if (collapsed) {
                    return (
                      <Link
                        key={href}
                        href={
                          kegiatanAsesor.length === 1
                            ? `/penilaian/monitoring/kegiatan/${kegiatanAsesor[0].id}`
                            : "/penilaian/monitoring"
                        }
                        title={label}
                        className={cn(
                          "flex h-10 w-full items-center justify-center rounded-md text-sm transition-colors",
                          isParentActive
                            ? "bg-sidebar-primary text-sidebar-primary-foreground font-medium"
                            : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                        )}
                      >
                        <Icon className="size-4 shrink-0" />
                      </Link>
                    );
                  }

                  return (
                    <div key={href} className="flex flex-col gap-1">
                      <div
                        className={cn(
                          "group flex items-center justify-between rounded-md text-sm transition-colors",
                          isParentActive && !hrefAktif?.startsWith("/penilaian/monitoring/kegiatan/")
                            ? "bg-sidebar-primary text-sidebar-primary-foreground font-medium"
                            : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                        )}
                      >
                        <Link
                          href={
                            kegiatanAsesor.length === 1
                              ? `/penilaian/monitoring/kegiatan/${kegiatanAsesor[0].id}`
                              : "/penilaian/monitoring"
                          }
                          className="flex flex-1 items-center gap-3 px-3 py-2"
                        >
                          <Icon className="size-4 shrink-0" />
                          <span className="truncate">{label}</span>
                        </Link>
                        {kegiatanAsesor.length > 0 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setTreeMonitoringOpen((prev) => !prev);
                            }}
                            className="mr-1.5 rounded p-1 hover:bg-sidebar-accent/50 text-sidebar-foreground/60 transition-transform cursor-pointer"
                            title={treeMonitoringOpen ? "Ciutkan Kegiatan" : "Buka Kegiatan"}
                          >
                            <ChevronDown
                              className={cn(
                                "size-3.5 transition-transform duration-200",
                                !treeMonitoringOpen && "-rotate-90",
                              )}
                            />
                          </button>
                        )}
                      </div>

                      {treeMonitoringOpen && kegiatanAsesor.length > 0 && (
                        <div className="ml-4 flex flex-col gap-0.5 border-l border-sidebar-border/60 pl-2">
                          {kegiatanAsesor.map((k) => {
                            const itemHref = `/penilaian/monitoring/kegiatan/${k.id}`;
                            const itemAktif = pathname === itemHref || pathname.startsWith(itemHref + "/");
                            return (
                              <Link
                                key={k.id}
                                href={itemHref}
                                className={cn(
                                  "flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs transition-colors",
                                  itemAktif
                                    ? "bg-sidebar-primary text-sidebar-primary-foreground font-medium"
                                    : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                                )}
                                title={k.judul}
                              >
                                <Calendar className="size-3.5 shrink-0 opacity-70" />
                                <span className="truncate">{k.judul}</span>
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <Link
                    key={href}
                    href={href}
                    title={collapsed ? label : undefined}
                    className={cn(
                      "flex items-center rounded-md text-sm transition-colors",
                      collapsed ? "h-10 w-full justify-center" : "gap-3 px-3 py-2",
                      aktif
                        ? "bg-sidebar-primary text-sidebar-primary-foreground font-medium"
                        : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                    )}
                  >
                    <Icon className="size-4 shrink-0" />
                    {!collapsed && <span className="truncate">{label}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </aside>
  );
}
