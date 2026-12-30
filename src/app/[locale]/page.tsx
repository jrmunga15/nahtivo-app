import { Suspense } from "react";
import { notFound } from "next/navigation";
import { isValidLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isWaitlistMode } from "@/lib/siteMode";
import HomePage, { HomeLoading } from "@/components/HomePage";
import WaitlistLanding from "@/components/WaitlistLanding";

export default async function LandingPage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const dict = await getDictionary(locale);

  return isWaitlistMode() ? (
    <WaitlistLanding locale={locale} dict={dict} />
  ) : (
    <Suspense fallback={<HomeLoading locale={locale} dict={dict} />}>
      <HomePage locale={locale} dict={dict} />
    </Suspense>
  );
}
