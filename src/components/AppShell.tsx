import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { displayFont } from "@/lib/displayFont";
import { homePath } from "@/lib/siteMode";
import Header from "./Header";
import HeaderBar from "./HeaderBar";
import SiteFooter from "./SiteFooter";
import Stripe from "./Stripe";

export default function AppShell({
  locale,
  dict,
  children,
  loading = false,
}: {
  locale: Locale;
  dict: Dictionary;
  children: React.ReactNode;
  // Loading screens must appear at once, without asking who is signed in.
  loading?: boolean;
}) {
  return (
    <div className={`${displayFont.variable} flex min-h-full flex-1 flex-col text-bosque`}>
      {loading ? (
        <HeaderBar locale={locale} nav={dict.nav} home={homePath(locale)} />
      ) : (
        <Header locale={locale} dict={dict} />
      )}
      <Stripe />
      <main className="flex flex-1 flex-col">{children}</main>
      <Stripe />
      <SiteFooter locale={locale} dict={dict} />
    </div>
  );
}
