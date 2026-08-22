import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { db } from "@/lib/db";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  try {
    const settings = await db.appSetting.findFirst()
    const appName = settings?.appName || "SIMPATIK"
    const institutionName = settings?.institutionName
    const title = institutionName ? `${appName} - ${institutionName}` : appName
    return {
      title,
      description: institutionName || `Sistem Informasi Manajemen ATK`,
      icons: {
        icon: settings?.logoUrl || "/favicon.svg",
      },
    }
  } catch {
    return {
      title: "SIMPATIK",
      description: "Sistem Informasi Manajemen Alat Tulis Kantor",
      icons: { icon: "/favicon.svg" },
    }
  }
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}