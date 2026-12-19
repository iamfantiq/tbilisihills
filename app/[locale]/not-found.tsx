"use client";

import Link from "next/link";
import { useLocale } from "@/components/providers";

export default function NotFound() {
  const { t, href } = useLocale();
  return (
    <section className="container-x py-24 text-center">
      <p className="eyebrow">404</p>
      <h1 className="font-display mt-3 text-4xl md:text-5xl">{t.notFound.title}</h1>
      <p className="mx-auto mt-4 max-w-md text-muted">{t.notFound.body}</p>
      <Link href={href("/properties")} className="btn btn-primary mt-8">
        {t.notFound.back}
      </Link>
    </section>
  );
}
