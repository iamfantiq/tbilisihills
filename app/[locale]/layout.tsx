import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import "../globals.css";
import { getDict } from "@/lib/dict";
import { isLocale, locales } from "@/lib/i18n";
import { Providers } from "@/components/providers";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Dock } from "@/components/Dock";
import { CompareDrawer } from "@/components/Compare";
import { EnquiryModal } from "@/components/EnquiryModal";
import { AssistantProvider } from "@/components/assistant/AssistantProvider";
import { publicAssistantConfig } from "@/lib/ai/config";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDict(locale);
  return {
    title: { default: t.meta.title, template: `%s · ${t.meta.site}` },
    description: t.meta.description,
    robots: { index: false, follow: false }, // prototype
  };
}

export const viewport: Viewport = {
  themeColor: "#F6F4EF",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDict(locale);

  return (
    <html lang={locale}>
      <body className="flex min-h-dvh flex-col">
        <Providers locale={locale} dict={dict}>
          <AssistantProvider config={publicAssistantConfig()}>
            <Header />
            <main id="main" tabIndex={-1} className="flex-1 outline-none">
              {children}
            </main>
            <Footer locale={locale} />
            <Dock />
            <CompareDrawer />
            <EnquiryModal />
          </AssistantProvider>
        </Providers>
      </body>
    </html>
  );
}
