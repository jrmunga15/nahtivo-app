import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { isValidLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { homePath, isWaitlistMode } from "@/lib/siteMode";
import DraftNotice from "@/components/DraftNotice";
import HomePage, { HomeLoading } from "@/components/HomePage";

// Preview of the new home while the waitlist page is up. proxy.ts lets only
// admins in; once the site opens, this address just leads to the real home.
export default async function HomePreview({
  params,
}: PageProps<"/[locale]/inicio">) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  if (!isWaitlistMode()) redirect(homePath(locale));

  const props = {
    locale,
    dict: await getDictionary(locale),
    notice: <DraftNotice />,
  };

  return (
    <Suspense fallback={<HomeLoading {...props} />}>
      <HomePage {...props} />
    </Suspense>
  );
}
