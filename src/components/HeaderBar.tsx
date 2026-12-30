import Image from "next/image";
import Link from "next/link";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import LanguageSwitcher from "./LanguageSwitcher";

// Only the look, with nothing to wait for, so the loading and error screens
// can show it too. "/cuenta" sends anyone signed out to the login page.
export default function HeaderBar({
  locale,
  nav,
  home,
  signedOut = false,
}: {
  locale: Locale;
  nav: Dictionary["nav"];
  home: string;
  signedOut?: boolean;
}) {
  const links = [
    { href: `${home}#salidas`, label: nav.outings },
    { href: `${home}#guias`, label: nav.guides },
    signedOut
      ? { href: `/${locale}/cuenta/ingresar`, label: nav.logIn }
      : { href: `/${locale}/cuenta`, label: nav.myAccount },
  ];

  return (
    <header className="bg-bosque text-white">
      <div className="mx-auto grid w-full max-w-[1160px] grid-cols-[1fr_auto] items-center gap-x-7 px-5 sm:px-8 md:grid-cols-[1fr_auto_auto]">
        <Link href={home} className="flex min-h-[72px] items-center">
          <Image
            src="/nahtivo-logo-white.png"
            alt="Nahtivo"
            width={140}
            height={28}
            className="h-6 w-auto sm:h-7"
            loading="eager"
          />
        </Link>
        <div className="md:order-last">
          <LanguageSwitcher locale={locale} variant="dark" />
        </div>
        {/* Its own row on phones: three links are too few to hide in a menu. */}
        <nav className="grid grid-cols-3 max-md:col-span-2 max-md:-mx-5 max-md:border-t-2 max-md:border-dashed max-md:border-white/30 sm:max-md:-mx-8 md:flex md:gap-7">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="flex min-h-[52px] items-center justify-center text-lg font-bold whitespace-nowrap hover:text-sol"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
