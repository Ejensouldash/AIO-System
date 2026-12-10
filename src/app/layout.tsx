import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { MainLayout } from "@/components/layout/MainLayout";
import { I18nProvider } from "@/components/i18n/I18nProvider";
import { getServerLocale } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#0f172a",
};

export const metadata: Metadata = {
  title: "AIO System - Enterprise Operations",
  description: "Enterprise Operations & Supply Chain Management System",
};

const inter = Inter({ subsets: ["latin"], display: "swap" });

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getServerLocale();

  return (
    <html lang={locale} className="bg-gray-50 text-gray-900 light" style={{ colorScheme: 'light' }}>
      <body className={`${inter.className} min-h-full flex flex-col bg-gray-50 text-gray-900`}>
        <I18nProvider initialLocale={locale}>
          <MainLayout>{children}</MainLayout>
        </I18nProvider>
      </body>
    </html>
  );
}
