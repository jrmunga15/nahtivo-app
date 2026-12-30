import Link from "next/link";
import { locale as currentLocale } from "next/root-params";
import AppShell from "@/components/AppShell";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { defaultLocale, isValidLocale } from "@/lib/i18n/config";
import { homePath } from "@/lib/siteMode";

export default async function NotFound() {
  const value = await currentLocale();
  const locale = value && isValidLocale(value) ? value : defaultLocale;
  const dict = await getDictionary(locale);
  const t = dict.notFoundPage;
  const home = homePath(locale);

  return (
    <AppShell locale={locale} dict={dict}>
      <section className="flex-1 bg-sol py-14 md:py-20">
        <div className="mx-auto w-full max-w-[1160px] px-5 sm:px-8">
          <h1 className="font-display text-[clamp(2.7rem,8.4vw,6rem)] leading-[1.02] text-balance">
            {t.title}
          </h1>
          <p className="mt-6 max-w-xl text-xl">{t.body}</p>
          <p className="mt-9 grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-1 rounded-2xl bg-bosque px-5 py-6 text-lg text-white sm:grid-cols-[170px_1fr_auto] sm:px-8">
            <span className="font-display text-2xl text-sol">{t.today}</span>
            <span className="font-display text-xl max-sm:order-last max-sm:col-span-2 sm:text-[22px]">
              {t.thisPage}
            </span>
            <span className="font-bold">{t.notLeaving}</span>
          </p>
          <div className="mt-8 flex flex-col items-start gap-3">
            <Link
              href={`${home}#salidas`}
              className="inline-flex min-h-14 items-center rounded-xl bg-bosque px-7 font-display text-xl text-white hover:bg-verde"
            >
              {t.seeOutings}
            </Link>
            <Link
              href={`${home}#guias`}
              className="inline-flex min-h-11 items-center text-lg font-bold underline underline-offset-4"
            >
              {t.meetGuides}
            </Link>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
