import { notFound } from "next/navigation";

import { HomePage } from "@/components/pages/HomePage";
import { pageMetadata } from "@/components/pages/metadata";
import { PREFIXED_LANGS, isLang } from "@/lib/site";

// The other language lives under its prefix (e.g. /ar/); only those pages are built.
export const dynamicParams = false;
export const generateStaticParams = () => PREFIXED_LANGS.map((lang) => ({ lang }));

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props) {
  const { lang } = await params;
  return isLang(lang) ? pageMetadata(lang, "/") : {};
}

export default async function Page({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return <HomePage lang={lang} />;
}
