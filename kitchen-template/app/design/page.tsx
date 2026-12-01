import { DesignPage } from "@/components/pages/DesignPage";
import { pageMetadata } from "@/components/pages/metadata";
import { DEFAULT_LANG } from "@/lib/site";

export const metadata = pageMetadata(DEFAULT_LANG, "/design/");

export default function Page() {
  return <DesignPage lang={DEFAULT_LANG} />;
}
