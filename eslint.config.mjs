import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// ===== Penegakan hierarki impor (docs/dev-guide/struktur-kode.md) =====
// Arah dependensi selalu ke bawah: app -> features -> server -> lib.
// Impor lintas lapis yang dilarang gagal saat `npm run lint` / CI.
const larang = (files, group, pesan) => ({
  files,
  rules: {
    "no-restricted-imports": ["error", { patterns: [{ group, message: pesan }] }],
  },
});

const aturanHierarki = [
  larang(
    ["src/app/**"],
    ["@/server/*", "@/generated/*"],
    "Lapis app tidak boleh menyentuh infrastruktur langsung — lewat features/*.",
  ),
  larang(
    ["src/features/**"],
    ["@/app/*"],
    "Lapis features tidak boleh mengimpor app (arah dependensi terbalik).",
  ),
  larang(
    ["src/components/**"],
    ["@/app/*", "@/features/*", "@/server/*"],
    "Components harus generik — logika domain tinggal di features/*.",
  ),
  larang(
    ["src/server/**"],
    ["@/app/*", "@/features/*", "@/components/*"],
    "Lapis server (infrastruktur) tidak boleh mengimpor lapis di atasnya.",
  ),
  larang(
    ["src/lib/**"],
    ["@/app/*", "@/features/*", "@/server/*", "@/components/*", "@/generated/*"],
    "Lapis lib harus util murni tanpa dependensi internal lain.",
  ),
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  ...aturanHierarki,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "src/generated/**",
    // Proyek Node.js terpisah (bukan Next.js/React) — punya tooling sendiri.
    "notif-service/**",
  ]),
]);

export default eslintConfig;
