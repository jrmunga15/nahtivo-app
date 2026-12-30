import { locale as currentLocale } from "next/root-params";
import AppShell from "@/components/AppShell";
import {
  dayGrid,
  dayTile,
  outingCard,
  outingsTitle,
} from "@/components/outing-styles";
import { defaultLocale, isValidLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

export default async function OutingsLoading() {
  const value = await currentLocale();
  const locale = value && isValidLocale(value) ? value : defaultLocale;
  const dict = await getDictionary(locale);
  const bar = "block h-5 rounded-md";

  return (
    <AppShell locale={locale} dict={dict} loading>
      <section className="bg-sol py-8 md:py-16">
        <div className="mx-auto w-full max-w-[1160px] px-5 sm:px-8">
          <p role="status" className={outingsTitle}>
            {dict.loading.outings}
          </p>
          <div aria-hidden className={dayGrid}>
            {[1, 2, 3, 4].map((n) => (
              <span key={n} className={`${dayTile} bg-white/45`} />
            ))}
          </div>
        </div>
      </section>
      <section aria-hidden className="flex-1 bg-crema py-8 md:py-16">
        <div className="mx-auto w-full max-w-[1160px] px-5 sm:px-8">
          <div className={outingCard}>
            <span className="block h-[200px] bg-bosque/20 sm:h-[300px]" />
            <span className="grid content-start gap-4 p-5 lg:p-7">
              {["w-2/5", "w-11/12", "w-3/4", "w-3/5"].map((width) => (
                <span key={width} className={`${bar} bg-bosque/20 ${width}`} />
              ))}
            </span>
            <span className="grid content-start gap-4 bg-bosque p-5 lg:p-7">
              {["w-1/2", "w-2/5"].map((width) => (
                <span key={width} className={`${bar} bg-white/30 ${width}`} />
              ))}
            </span>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
