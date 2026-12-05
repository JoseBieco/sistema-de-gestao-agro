import type React from "react";
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { PersistentShell } from "@/components/layout/app-shell";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Agro360 Pro",
  description:
    "Sistema completo de gestão agropecuária - Controle de rebanho, sanitário e financeiro",
  keywords: [
    "pecuária",
    "gestão",
    "rebanho",
    "bovinos",
    "agronegócio",
    "fazenda",
  ],
  icons: {
    icon: [
      {
        // url: "/icon-light-32x32.png",
        url: "/icon1.png",
        media: "(prefers-color-scheme: light)",
      },
      // {
      //   url: "/icon-dark-32x32.png",
      //   media: "(prefers-color-scheme: dark)",
      // },
      {
        url: "/icon0.svg",
        type: "image/svg+xml",
      },
    ],
    apple: "/apple-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#1a5f2a" },
    { media: "(prefers-color-scheme: dark)", color: "#0f2414" },
  ],
  colorScheme: "light dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          enableColorScheme
          disableTransitionOnChange
        >
          <PersistentShell>{children}</PersistentShell>
          <Analytics />
          <Toaster position="bottom-right" />
        </ThemeProvider>
      </body>
    </html>
  );
}
