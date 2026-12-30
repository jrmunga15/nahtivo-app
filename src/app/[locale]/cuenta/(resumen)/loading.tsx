import { locale as currentLocale } from "next/root-params";
import AppShell from "@/components/AppShell";
import Ticket from "@/components/Ticket";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { defaultLocale, isValidLocale } from "@/lib/i18n/config";

export default async function AccountLoading() {
  const value = await currentLocale();
  const locale = value && isValidLocale(value) ? value : defaultLocale;
  const dict = await getDictionary(locale);
  const t = dict.account.dashboard;

  return (
    <AppShell locale={locale} dict={dict} loading>
      <section className="flex-1 bg-sol py-10 md:py-20">
        <div className="mx-auto grid w-full max-w-[1160px] gap-8 px-5 sm:px-8 md:grid-cols-[1fr_400px] lg:grid-cols-[1fr_520px] md:gap-16">
          <div role="status">
            <p className="font-display text-[clamp(2.2rem,5vw,3.75rem)] leading-[1.05] text-balance">
              {t.loadingTitle}
            </p>
            <p className="mt-4 text-xl">{t.loadingBody}</p>
          </div>
          <Ticket on="sol">
            <div aria-hidden className="grid gap-4">
              {["w-3/5", "w-4/5", "w-1/2", "w-11/12", "w-2/3"].map((width) => (
                <span
                  key={width}
                  className={`block h-6 rounded-md bg-bosque/20 ${width}`}
                />
              ))}
            </div>
          </Ticket>
        </div>
      </section>
    </AppShell>
  );
}
