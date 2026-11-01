import type { Metadata } from "next";
import { Geist, Geist_Mono, Inter } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { Toaster } from "@/components/ui/sonner";
import { bacaTampilan } from "@/features/tampilan/tema-aktif";
import { hitungForeground } from "@/features/tampilan/katalog";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Penilaian Kompetensi",
  description: "Aplikasi asesmen penilaian kompetensi",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Tema instansi + mode gelap dirender server-side agar tidak flash saat load
  const { tema, gelap, custom } = await bacaTampilan();

  return (
    <html
      lang="id"
      data-theme={tema}
      className={cn(
        "h-full antialiased font-sans",
        gelap && "dark",
        geistSans.variable,
        geistMono.variable,
        inter.variable,
      )}
    >
      <head>
        {custom && (
          <style
            id="custom-theme-vars"
            dangerouslySetInnerHTML={{
              __html: `
                :root[data-theme="${tema}"] {
                  ${
                    custom.primary
                      ? `--primary: ${custom.primary}; --primary-foreground: ${hitungForeground(custom.primary)}; --ring: ${custom.primary}; --sidebar-primary: ${custom.primary}; --sidebar-primary-foreground: ${hitungForeground(custom.primary)};`
                      : ""
                  }
                  ${
                    custom.secondary
                      ? `--secondary: ${custom.secondary}; --secondary-foreground: ${hitungForeground(custom.secondary)}; --accent: ${custom.secondary}; --accent-foreground: ${hitungForeground(custom.secondary)};`
                      : ""
                  }
                  ${
                    custom.sidebar
                      ? `--sidebar: ${custom.sidebar}; --sidebar-foreground: ${hitungForeground(custom.sidebar)}; --sidebar-accent: ${custom.secondary || custom.sidebar}; --sidebar-accent-foreground: ${hitungForeground(custom.secondary || custom.sidebar)};`
                      : ""
                  }
                }
              `,
            }}
          />
        )}
      </head>
      <body className="min-h-full flex flex-col">
        {children}
        <Toaster position="top-right" />
      </body>
    </html>
  );
}
