import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isValidLocale, locales } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { homePath, isWaitlistMode } from "@/lib/siteMode";
import { whatsAppUrl } from "@/lib/social";
import { ErrorContentProvider } from "@/components/ErrorScreen";
import HtmlShell from "@/components/HtmlShell";
import SiteAnalytics from "@/components/SiteAnalytics";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};

  const { meta } = await getDictionary(locale);
  const description = isWaitlistMode()
    ? meta.waitlistDescription
    : meta.description;

  return {
    metadataBase: new URL("https://www.nahtivo.com"),
    title: meta.title,
    description,
    openGraph: {
      type: "website",
      siteName: "Nahtivo",
      title: meta.title,
      description,
      locale: meta.ogLocale,
      url: `/${locale}`,
    },
    twitter: {
      card: "summary_large_image",
      title: meta.title,
      description,
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const { nav, errorPage, account } = await getDictionary(locale);

  return (
    <HtmlShell lang={locale}>
      <ErrorContentProvider
        value={{
          locale,
          nav,
          home: homePath(locale),
          text: errorPage,
          accountText: account.error,
          helpUrl: whatsAppUrl,
        }}
      >
        {children}
      </ErrorContentProvider>
      <SiteAnalytics />
    </HtmlShell>
  );
}
