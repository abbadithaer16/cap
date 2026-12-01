import { notFound } from "next/navigation";

import { DesignPage } from "@/components/pages/DesignPage";
import { pageMetadata } from "@/components/pages/metadata";
import { PREFIXED_LANGS, isLang } from "@/lib/site";

export const dynamicParams = false;
export const generateStaticParams = () => PREFIXED_LANGS.map((lang) => ({ lang }));

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props) {
  const { lang } = await params;
  return isLang(lang) ? pageMetadata(lang, "/design/") : {};
}

export default async function Page({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return <DesignPage lang={lang} />;
}
