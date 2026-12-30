import { locale as currentLocale } from "next/root-params";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { defaultLocale, isValidLocale } from "@/lib/i18n/config";
import AppShell from "./AppShell";

// Same shape as GuideIntro. Loading files get no params, so the language comes
// from the root of the address.
export default async function GuideLoading() {
  const value = await currentLocale();
  const locale = value && isValidLocale(value) ? value : defaultLocale;
  const dict = await getDictionary(locale);
  const bar = "block h-5 rounded-md bg-bosque/25";

  return (
    <AppShell locale={locale} dict={dict} loading>
      <section className="flex-1 bg-sol">
        <div className="mx-auto grid w-full max-w-[1160px] gap-8 px-5 py-8 sm:px-8 md:grid-cols-[5fr_7fr] md:items-center md:gap-14 md:py-16">
          <div className="aspect-[4/5] rounded-2xl border-4 border-bosque bg-verde max-md:max-h-[430px] max-md:w-full" />
          <div>
            <p
              role="status"
              className="font-display text-[clamp(2.4rem,5.4vw,4.5rem)] leading-[1.03] text-balance"
            >
              {dict.loading.guide}
            </p>
            <div aria-hidden className="mt-7 grid max-w-xl gap-3.5">
              <span className={bar} />
              <span className={`${bar} w-11/12`} />
              <span className={`${bar} w-3/5`} />
            </div>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
