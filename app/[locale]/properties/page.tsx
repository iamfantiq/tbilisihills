import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDict } from "@/lib/dict";
import { isLocale } from "@/lib/i18n";
import { PropertyFinder } from "@/components/PropertyFinder";
import { SampleNote } from "@/components/ui";

export async function generateMetadata({ params }: PageProps<"/[locale]/properties">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: getDict(locale).finder.title } : {};
}

export default async function PropertiesPage({ params }: PageProps<"/[locale]/properties">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDict(locale);
  return (
    <>
      <div className="container-x pb-6 pt-8 md:pb-8 md:pt-12">
        <h1 className="font-display text-[2.25rem] leading-[1.05] md:text-[3.25rem]">{t.finder.title}</h1>
        <p className="mt-3 max-w-2xl text-muted md:text-lg">{t.finder.intro}</p>
        <SampleNote t={t} className="mt-4" />
      </div>
      <PropertyFinder />
    </>
  );
}
