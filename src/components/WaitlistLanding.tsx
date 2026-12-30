import Image from "next/image";
import Link from "next/link";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { socialLinks } from "@/lib/social";
import LanguageSwitcher from "./LanguageSwitcher";
import SubscribeForm from "./SubscribeForm";

export default function WaitlistLanding({
  locale,
  dict,
}: {
  locale: Locale;
  dict: Dictionary;
}) {
  const t = dict.landing;
  const w = dict.waitlist;

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      <Image
        src="/landing/hero.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover object-[center_30%]"
      />
      <div className="absolute inset-0 bg-linear-to-b from-bosque/75 via-bosque/55 to-bosque/90" />

      <header className="relative z-10 flex items-center justify-between px-5 py-5 sm:px-10">
        <Image
          src="/nahtivo-logo-white.png"
          alt="Nahtivo"
          width={140}
          height={28}
          className="h-8 w-auto"
          priority
        />
        <LanguageSwitcher locale={locale} variant="dark" />
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-6 py-10 text-center">
        <span className="mb-5 rounded-full bg-acento/15 px-4 py-1 text-xs font-bold tracking-[0.15em] text-acento uppercase">
          {w.eyebrow}
        </span>
        <h1 className="font-heading text-[clamp(2.4rem,6.5vw,4.8rem)] leading-[1.05] font-black tracking-tight text-white uppercase">
          {t.hero.titleLine1}
          <br />
          <span className="text-acento">{t.hero.titleEmphasis}</span>
          <br />
          {t.hero.titleLine3}
        </h1>
        <p className="mt-6 font-heading text-xl font-bold text-balance text-white sm:text-2xl">
          {w.lead}
        </p>
        <p className="mx-auto mt-3 max-w-xl text-lg text-pretty text-white/85">
          {w.subtitle}
        </p>

        <div className="mt-9 w-full max-w-xl text-left">
          <h2 className="mb-3 text-center font-heading text-xl font-bold text-white">
            {w.formTitle}
          </h2>
          <SubscribeForm dict={dict} submitLabel={w.submit} />
        </div>
      </main>

      <footer className="relative z-10 flex flex-col items-center gap-3 px-6 pt-4 pb-8 text-xs text-white/60">
        <div className="flex flex-wrap justify-center gap-2">
          {socialLinks.map((social) => {
            const isExternal = social.href.startsWith("http");
            return (
              <a
                key={social.href}
                href={social.href}
                target={isExternal ? "_blank" : undefined}
                rel={isExternal ? "noopener noreferrer" : undefined}
                className="flex items-center gap-1.5 rounded-full border border-white/25 px-3 py-1.5 font-semibold text-white/80 transition-colors hover:border-acento hover:text-acento"
              >
                <span aria-hidden>{social.icon}</span>
                {social.name}
              </a>
            );
          })}
        </div>
        <p>
          © {new Date().getFullYear()} Nahtivo ·{" "}
          <Link
            href={`/${locale}/terminos`}
            className="underline hover:text-white"
          >
            {dict.siteFooter.terms}
          </Link>{" "}
          ·{" "}
          <Link
            href={`/${locale}/privacidad`}
            className="underline hover:text-white"
          >
            {dict.siteFooter.privacy}
          </Link>
        </p>
      </footer>
    </div>
  );
}
