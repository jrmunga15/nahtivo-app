import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isValidLocale } from "@/lib/i18n/config";

// The address holds the key to a booking: keep it out of search engines and
// don't tell other sites about it.
export async function generateMetadata({
  params,
}: LayoutProps<"/[locale]/reserva">): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  const { reservation } = await getDictionary(locale);
  return {
    title: `${reservation.metaTitle} | Nahtivo`,
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}

export default function ReservationLayout({
  children,
}: LayoutProps<"/[locale]/reserva">) {
  return children;
}
