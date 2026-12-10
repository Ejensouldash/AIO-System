import type { Metadata } from "next";
import { LanguageSwitcher } from "@/components/i18n/LanguageSwitcher";
import { getServerI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { pick } = await getServerI18n();
  return {
    title: pick("Asset Details", "Butiran Aset"),
    description: pick("View Asset Information", "Lihat Maklumat Aset"),
  };
}

export default async function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { pick } = await getServerI18n();

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="max-w-2xl mx-auto px-4 pt-4 sm:px-6 md:px-8 flex items-center justify-between gap-3">
        <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
          {pick("Asset QR Verification", "Pengesahan QR Aset")}
        </span>
        <LanguageSwitcher variant="standalone" />
      </header>
      {children}
    </div>
  );
}
