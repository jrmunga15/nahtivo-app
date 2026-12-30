import Image from "next/image";
import Link from "next/link";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { socialLinks } from "@/lib/social";

export default function SiteFooter({
  locale,
  dict,
}: {
  locale: Locale;
  dict: Dictionary;
}) {
  const t = dict.siteFooter;

  return (
    <footer className="mt-auto bg-bosque px-5 pt-14 pb-8 text-white/80 sm:px-8">
      <div className="mx-auto grid w-full max-w-[1096px] gap-10 sm:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <Image
            src="/nahtivo-logo-white.png"
            alt="Nahtivo"
            width={140}
            height={28}
            className="h-7 w-auto"
          />
          <p className="mt-3 max-w-xs text-base text-white/80">
            {dict.footer.tagline}
          </p>
          {socialLinks.length > 0 && (
            <div className="mt-4">
              <p className="mb-2 text-[15px] font-bold tracking-wide text-white/80 uppercase">
                {t.followUs}
              </p>
              <div className="flex flex-wrap gap-2">
                {socialLinks.map((social) => {
                  const isExternal = social.href.startsWith("http");
                  return (
                    <a
                      key={social.href}
                      href={social.href}
                      target={isExternal ? "_blank" : undefined}
                      rel={isExternal ? "noopener noreferrer" : undefined}
                      className="flex items-center min-h-11 rounded-full border border-white/35 px-4 text-[15px] font-semibold text-white/80 transition-colors hover:border-acento hover:text-acento"
                    >
                      {social.href.startsWith("tel:") ? t.call : social.name}
                    </a>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div>
          <p className="mb-1 text-[15px] font-bold tracking-wide text-white/80 uppercase">
            {t.exploreTitle}
          </p>
          <ul className="text-base">
            <li>
              <Link href={`/${locale}/tours`} className="inline-flex min-h-11 items-center hover:text-white">
                {t.catalog}
              </Link>
            </li>
            <li>
              <Link href={`/${locale}/blog`} className="inline-flex min-h-11 items-center hover:text-white">
                {t.blog}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="mb-1 text-[15px] font-bold tracking-wide text-white/80 uppercase">
            {t.legalTitle}
          </p>
          <ul className="text-base">
            <li>
              <Link href={`/${locale}/terminos`} className="inline-flex min-h-11 items-center hover:text-white">
                {t.terms}
              </Link>
            </li>
            <li>
              <Link href={`/${locale}/privacidad`} className="inline-flex min-h-11 items-center hover:text-white">
                {t.privacy}
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="mx-auto mt-10 w-full max-w-[1096px] border-t border-white/10 pt-6 text-base text-white/80">
        © {new Date().getFullYear()} Nahtivo. {dict.footer.rights}
      </div>
    </footer>
  );
}
