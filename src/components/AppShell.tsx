import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { displayFont } from "@/lib/displayFont";
import Header from "./Header";
import SiteFooter from "./SiteFooter";
import Stripe from "./Stripe";

export default function AppShell({
  locale,
  dict,
  children,
}: {
  locale: Locale;
  dict: Dictionary;
  children: React.ReactNode;
}) {
  return (
    <div className={`${displayFont.variable} flex min-h-full flex-1 flex-col text-bosque`}>
      <Header locale={locale} dict={dict} />
      <Stripe />
      <main className="flex flex-1 flex-col">{children}</main>
      <Stripe />
      <SiteFooter locale={locale} dict={dict} />
    </div>
  );
}
