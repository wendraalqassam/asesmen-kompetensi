import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production";

// CSP: tanpa sumber eksternal sama sekali (aset self-hosted semua).
// 'unsafe-eval' hanya untuk dev (HMR); 'unsafe-inline' style diperlukan Next/Tailwind.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // HSTS aktif efektif hanya lewat HTTPS (produksi di belakang nginx TLS)
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  reactCompiler: true,
  output: "standalone", // build ringkas untuk image Docker
  poweredByHeader: false,
  devIndicators: false,
  allowedDevOrigins: ["asesmen.arindra.online", "asesmen-penilaian.arindra.online"],
  experimental: {
    serverActions: {
      bodySizeLimit: "100mb",
      allowedOrigins: ["asesmen.arindra.online", "asesmen-penilaian.arindra.online"],
    },
  },
  // exceljs -> unzipper punya optional require('@aws-sdk/client-s3') (fitur S3
  // yg tak kita pakai) yg bikin Turbopack gagal resolve saat build kalau
  // di-bundle. Biarkan tetap eksternal (native require Node saat runtime).
  serverExternalPackages: ["exceljs"],
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default nextConfig;
