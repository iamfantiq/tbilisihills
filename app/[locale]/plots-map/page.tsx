import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDict } from "@/lib/dict";
import { isLocale } from "@/lib/i18n";
import { PlotExplorer } from "@/components/PlotExplorer";
import { SampleNote } from "@/components/ui";

export async function generateMetadata({ params }: PageProps<"/[locale]/plots-map">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: getDict(locale).plots.title } : {};
}

export default async function PlotsMapPage({ params }: PageProps<"/[locale]/plots-map">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDict(locale);
  return (
    <>
      <div className="container-x pb-5 pt-8 md:pt-10">
        <h1 className="font-display text-[2.25rem] leading-[1.05] md:text-[3rem]">{t.plots.title}</h1>
        <p className="mt-3 max-w-3xl text-muted md:text-lg">{t.plots.intro}</p>
        <SampleNote t={t} className="mt-4" />
      </div>
      <PlotExplorer />
    </>
  );
}
