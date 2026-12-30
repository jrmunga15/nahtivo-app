import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AppShell from "@/components/AppShell";
import NotifyForm from "@/components/NotifyForm";
import OutingsBrowser from "@/components/OutingsBrowser";
import { outingsTitle } from "@/components/outing-styles";
import { getTownName, towns } from "@/data/catalog";
import { getDepartures, getPublishedExperiences } from "@/lib/catalog";
import {
  formatDay,
  formatDayAndMonth,
  formatDayName,
  formatShortDay,
  formatTime,
  shortDayParts,
} from "@/lib/dates";
import { isValidLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { formatUSD } from "@/lib/money";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/tours">): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  const { catalog } = await getDictionary(locale);
  return {
    title: `${catalog.metaTitle} | Nahtivo`,
    description: catalog.metaDescription,
  };
}

export default async function OutingsPage({
  params,
}: PageProps<"/[locale]/tours">) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const dict = await getDictionary(locale);
  const t = dict.experience;
  const experiences = await getPublishedExperiences();
  const departures = await Promise.all(
    experiences.map((experience) => getDepartures(experience.id)),
  );

  if (experiences.length === 0) {
    const { board, notify } = dict.home;
    return (
      <AppShell locale={locale} dict={dict}>
        <section className="bg-sol py-8 md:py-16">
          <div className="mx-auto w-full max-w-[1160px] px-5 sm:px-8">
            <h1 className={outingsTitle}>{board.emptyTitle}</h1>
            <p className="mt-4 max-w-xl text-xl">{board.emptyBody}</p>
          </div>
        </section>
        <section className="flex-1 bg-crema py-8 md:py-16">
          <div className="mx-auto w-full max-w-[1160px] px-5 sm:px-8">
            <div className="max-w-xl">
              <h2 className="font-display text-[28px] leading-tight text-balance">
                {notify.title}
              </h2>
              <p className="mt-2.5 mb-5 text-xl">{notify.body}</p>
              <NotifyForm dict={dict} on="crema" />
            </div>
          </div>
        </section>
      </AppShell>
    );
  }

  const outings = experiences.map((experience, index) => {
    const { guide, durationHours: hours } = experience;
    return {
      id: experience.id,
      href: `/${locale}/experiencias/${experience.slug}`,
      town: experience.townSlug,
      title: experience.title[locale],
      guide: guide.name,
      guideFrom: dict.catalog.guideFrom
        .replace("{guide}", guide.name)
        .replace("{town}", getTownName(guide.townSlug)),
      quote: guide.bio[locale],
      photoUrl: guide.photoUrl,
      price: formatUSD(experience.priceUSD),
      facts: [
        hours === 1 ? t.oneHour : t.hours.replace("{count}", String(hours)),
        // Only worth saying when it isn't where the guide is from.
        ...(experience.townSlug !== guide.townSlug
          ? [getTownName(experience.townSlug)]
          : []),
      ],
      dates: departures[index].map((departure) => ({
        id: departure.id,
        day: departure.startsOn,
        startsAt: `${departure.startsOn} ${departure.startTime}`,
        label: formatShortDay(departure.startsOn, locale),
        dayAndMonth: formatDayAndMonth(departure.startsOn, locale),
        time: formatTime(departure.startTime, locale),
        spotsLeft: departure.spotsLeft,
      })),
    };
  });

  const days = [...new Set(departures.flat().map((d) => d.startsOn))]
    .sort()
    .map((day) => ({
      id: day,
      ...shortDayParts(day, locale),
      long: formatDay(day, locale),
      short: formatDayName(day, locale),
    }));

  return (
    <AppShell locale={locale} dict={dict}>
      <OutingsBrowser
        basePath={`/${locale}/tours`}
        days={days}
        towns={towns
          .filter((town) => experiences.some((e) => e.townSlug === town.slug))
          .map(({ slug, name }) => ({ slug, name }))}
        outings={outings}
        dict={dict}
      />
    </AppShell>
  );
}
