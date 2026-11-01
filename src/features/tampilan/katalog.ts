// Katalog tema UI — KONSEP-APLIKASI.md bab 6.2.
// Menambah tema = tambah entri di sini + blok [data-theme="..."] di src/styles/themes.css.

export const TEMA_DEFAULT = "government-clean";
export const COOKIE_TEMA = "jpt_theme";
export const COOKIE_MODE = "jpt_mode";

export interface Tema {
  id: string;
  nama: string;
  deskripsi: string;
  /** Swatch preview: [background, primary, accent/sidebar] — format CSS color */
  swatch: [string, string, string];
}

export const KATALOG_TEMA: Tema[] = [
  {
    id: "government-clean",
    nama: "Government Clean",
    deskripsi: "Putih bersih dengan aksen biru profesional — resmi dan terpercaya, khas aplikasi ASN modern.",
    swatch: ["oklch(1 0 0)", "oklch(0.5 0.17 255)", "oklch(0.95 0.02 250)"],
  },
  {
    id: "minimal-saas",
    nama: "Minimal SaaS",
    deskripsi: "Netral zinc khas shadcn — banyak whitespace, monokrom dengan satu aksen.",
    swatch: ["oklch(1 0 0)", "oklch(0.205 0 0)", "oklch(0.97 0 0)"],
  },
  {
    id: "neo-brutalist",
    nama: "Neo-Brutalist",
    deskripsi: "Border tebal, sudut tegas, kuning berani — unik dan kokoh.",
    swatch: ["oklch(0.98 0.01 90)", "oklch(0.85 0.17 95)", "oklch(0.145 0 0)"],
  },
  {
    id: "industrial-steel",
    nama: "Industrial Steel",
    deskripsi: "Abu baja + safety orange, garis tajam — nuansa mesin presisi.",
    swatch: ["oklch(0.96 0.005 260)", "oklch(0.66 0.2 42)", "oklch(0.3 0.01 260)"],
  },
  {
    id: "swiss-grid",
    nama: "Swiss Grid",
    deskripsi: "Hitam-putih tipografis dengan aksen merah — tegas dan timeless.",
    swatch: ["oklch(1 0 0)", "oklch(0.145 0 0)", "oklch(0.55 0.2 27)"],
  },
  {
    id: "carbon-engineering",
    nama: "Carbon Engineering",
    deskripsi: "Charcoal, sudut 90°, biru elektrik — command center teknis.",
    swatch: ["oklch(0.97 0 0)", "oklch(0.55 0.2 258)", "oklch(0.2 0 0)"],
  },
  {
    id: "kuning-formal",
    nama: "Kuning Formal",
    deskripsi: "Kuning-emas dan abu gelap — nuansa institusional, cocok utk identitas lembaga.",
    swatch: ["oklch(0.99 0.005 90)", "oklch(0.8 0.15 88)", "oklch(0.25 0.01 80)"],
  },
  {
    id: "soft-neumorphic",
    nama: "Soft Neumorphic",
    deskripsi: "Permukaan pastel, sudut membulat besar — lembut untuk sesi input panjang.",
    swatch: ["oklch(0.96 0.01 250)", "oklch(0.6 0.12 275)", "oklch(0.92 0.02 255)"],
  },
];

export interface PaletKustom {
  primary: string; // misal "#0284c7"
  secondary: string; // misal "#e0f2fe"
  sidebar: string; // misal "#f8fafc"
}

export interface PengaturanTemaValue {
  theme: string;
  custom?: Record<string, PaletKustom>;
}

export const PRESET_WARNA_INSTANSI: { nama: string; palet: PaletKustom }[] = [
  {
    nama: "Biru ASN / Kemenkeu",
    palet: { primary: "#0284c7", secondary: "#e0f2fe", sidebar: "#f8fafc" },
  },
  {
    nama: "Biru Dongker / Maritim",
    palet: { primary: "#1e3a8a", secondary: "#dbeafe", sidebar: "#f8fafc" },
  },
  {
    nama: "Hijau Emerald (Kemenag/KLHK)",
    palet: { primary: "#059669", secondary: "#d1fae5", sidebar: "#f0fdf4" },
  },
  {
    nama: "Merah Maroon (Kemendagri/BKN)",
    palet: { primary: "#b91c1c", secondary: "#fee2e2", sidebar: "#fef2f2" },
  },
  {
    nama: "Teal Modern (Kemenkes)",
    palet: { primary: "#0d9488", secondary: "#ccfbf1", sidebar: "#f0fdfa" },
  },
  {
    nama: "Kuning Emas / Pemda",
    palet: { primary: "#d97706", secondary: "#fef3c7", sidebar: "#fffbeb" },
  },
  {
    nama: "Ungu Royal",
    palet: { primary: "#7c3aed", secondary: "#ede9fe", sidebar: "#faf5ff" },
  },
  {
    nama: "Charcoal / Abu Baja",
    palet: { primary: "#334155", secondary: "#e2e8f0", sidebar: "#f8fafc" },
  },
];

/** Hitung warna teks (hitam / putih) berdasarkan kontras relatif warna latar hex. */
export function hitungForeground(hex: string): string {
  if (!hex) return "#ffffff";
  const h = hex.replace("#", "");
  if (h.length !== 3 && h.length !== 6) return "#ffffff";
  const r = parseInt(h.length === 3 ? h[0] + h[0] : h.substring(0, 2), 16);
  const g = parseInt(h.length === 3 ? h[1] + h[1] : h.substring(2, 4), 16);
  const b = parseInt(h.length === 3 ? h[2] + h[2] : h.substring(4, 6), 16);
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 160 ? "#0f172a" : "#ffffff";
}

export function temaValid(id: string): boolean {
  return KATALOG_TEMA.some((t) => t.id === id);
}
