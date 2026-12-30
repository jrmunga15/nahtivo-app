import type { Metadata } from "next";
import { isValidLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import NotFound from "../not-found";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/[...rest]">): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  const { notFoundPage } = await getDictionary(locale);
  return {
    title: `${notFoundPage.title} | Nahtivo`,
    robots: { index: false },
  };
}

// Catches every address no other page answers. It draws the screen instead of
// calling notFound(), because Next.js then sends an empty page that stays
// blank until its JavaScript loads. The price is a 200 status, so "noindex"
// keeps these addresses out of search engines.
export default function UnknownPage() {
  return <NotFound />;
}
