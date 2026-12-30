import Link from "next/link";
import Image from "next/image";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import LanguageSwitcher from "./LanguageSwitcher";
import { getSiteNavLinks } from "@/lib/navLinks";
import { getCurrentUser } from "@/lib/account";
import { signOutCustomer } from "@/lib/account-actions";

export default async function Header({
  locale,
  dict,
}: {
  locale: Locale;
  dict: Dictionary;
}) {
  const links = getSiteNavLinks(locale, dict);
  const { user } = await getCurrentUser();

  return (
    <header className="sticky top-0 z-10 border-b border-bosque/10 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <Link href={`/${locale}`} className="flex shrink-0 items-center gap-3">
          <Image
            src="/nahtivo-logo.png"
            alt="Nahtivo"
            width={130}
            height={29}
            className="h-6 w-auto sm:h-7"
            priority
          />
          <span className="hidden text-sm text-verde xl:inline">
            {dict.brand.tagline}
          </span>
        </Link>
        <nav className="flex items-center gap-2 whitespace-nowrap sm:gap-6">
          <div className="hidden items-center gap-6 lg:flex">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-sm font-semibold text-bosque hover:text-verde"
              >
                {link.label}
              </Link>
            ))}
          </div>
          <Link
            href={`/${locale}/tours`}
            className="text-sm font-semibold text-bosque hover:text-verde max-sm:hidden lg:hidden"
          >
            {dict.nav.catalog}
          </Link>

          {user ? (
            <div className="flex items-center gap-3">
              <Link
                href={`/${locale}/cuenta`}
                className="text-sm font-semibold text-bosque hover:text-verde"
              >
                {dict.nav.myAccount}
              </Link>
              <form action={signOutCustomer}>
                <input type="hidden" name="locale" value={locale} />
                <button
                  type="submit"
                  className="hidden text-sm font-semibold text-bosque/50 hover:text-bosque sm:inline"
                >
                  {dict.nav.logOut}
                </button>
              </form>
            </div>
          ) : (
            <Link
              href={`/${locale}/cuenta/ingresar`}
              className="rounded-full bg-verde px-3 py-2 sm:px-4 text-sm font-semibold text-white hover:opacity-90"
            >
              {dict.nav.logIn}
            </Link>
          )}

          <LanguageSwitcher locale={locale} />
        </nav>
      </div>
    </header>
  );
}
