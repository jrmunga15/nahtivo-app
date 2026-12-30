import Link from "next/link";
import Image from "next/image";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { homePath } from "@/lib/siteMode";
import { getCurrentUser } from "@/lib/account";
import LanguageSwitcher from "./LanguageSwitcher";

export default async function Header({
  locale,
  dict,
}: {
  locale: Locale;
  dict: Dictionary;
}) {
  const { user } = await getCurrentUser();
  const home = homePath(locale);
  const linkClass =
    "inline-flex min-h-11 items-center font-bold whitespace-nowrap hover:text-sol";

  return (
    <header className="bg-bosque text-white">
      <div className="mx-auto flex min-h-[72px] w-full max-w-[1160px] items-center justify-between gap-4 px-5 sm:px-8">
        <Link href={home} className="inline-flex min-h-11 items-center">
          <Image
            src="/nahtivo-logo-white.png"
            alt="Nahtivo"
            width={140}
            height={28}
            className="h-6 w-auto sm:h-7"
            loading="eager"
          />
        </Link>
        <nav className="flex items-center gap-4 sm:gap-7">
          <Link
            href={`${home}#salidas`}
            className={`${linkClass} max-md:hidden`}
          >
            {dict.nav.outings}
          </Link>
          <Link href={`${home}#guias`} className={`${linkClass} max-md:hidden`}>
            {dict.nav.guides}
          </Link>
          <Link
            href={user ? `/${locale}/cuenta` : `/${locale}/cuenta/ingresar`}
            className={linkClass}
          >
            {user ? dict.nav.myAccount : dict.nav.logIn}
          </Link>
          <LanguageSwitcher locale={locale} variant="dark" />
        </nav>
      </div>
    </header>
  );
}
