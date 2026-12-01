import { HomePage } from "@/components/pages/HomePage";
import { pageMetadata } from "@/components/pages/metadata";
import { DEFAULT_LANG } from "@/lib/site";

export const metadata = pageMetadata(DEFAULT_LANG, "/");

export default function Page() {
  return <HomePage lang={DEFAULT_LANG} />;
}
