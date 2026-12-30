import Image from "next/image";
import Link from "next/link";
import { getTownName, towns } from "@/data/catalog";
import {
  getNextDepartures,
  getPublishedExperiences,
  type Experience,
} from "@/lib/catalog";
import { formatShortDay, formatTime } from "@/lib/dates";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { spotsText } from "@/lib/spots";
import AppShell from "./AppShell";
import ScrollToHash from "./ScrollToHash";

const DATES_SHOWN = 6;

const container = "mx-auto w-full max-w-[1160px] px-5 sm:px-8";

// Stacked on phones and tablets, a departure board from lg up.
const boardRow =
  "lg:grid lg:grid-cols-[170px_110px_1fr_170px_150px] lg:items-center lg:gap-5";

export default async function HomePage({
  locale,
  dict,
  notice,
}: {
  locale: Locale;
  dict: Dictionary;
  notice?: React.ReactNode;
}) {
  const t = dict.home;
  const experiences = await getPublishedExperiences();
  const departures = await getNextDepartures(experiences);

  const experiencePath = (experience: Experience) =>
    `/${locale}/experiencias/${experience.slug}`;

  // A guide with one experience goes straight to it, where they introduce
  // themselves anyway; with several, to their own page.
  const guides = [...new Map(experiences.map((e) => [e.guide.id, e.guide]))]
    .map(([, guide]) => guide)
    .map((guide) => {
      const theirs = experiences.filter((e) => e.guide.id === guide.id);
      return {
        guide,
        href:
          theirs.length === 1
            ? experiencePath(theirs[0])
            : `/${locale}/guias/${guide.slug}`,
      };
    });

  const usedTowns = towns
    .filter((town) => experiences.some((e) => e.townSlug === town.slug))
    .map((town) => ({
      ...town,
      outings: departures.filter((d) => d.experience.townSlug === town.slug)
        .length,
    }));

  const outingsText = (count: number) =>
    count === 0
      ? t.noOutings
      : count === 1
        ? t.oneOuting
        : t.outings.replace("{count}", String(count));

  return (
    <AppShell locale={locale} dict={dict}>
      <ScrollToHash />
      {notice}

      <Opening t={t}>
            {departures.length > 0 ? (
              <>
                <div
                  aria-hidden
                  className={`${boardRow} py-3 text-[15px] font-bold text-white/75 max-lg:hidden`}
                >
                  <span>{t.board.day}</span>
                  <span>{t.board.time}</span>
                  <span>{t.board.outing}</span>
                  <span>{t.board.guide}</span>
                  <span className="text-right">{t.board.spots}</span>
                </div>
                <ul className="divide-y-2 divide-dashed divide-white/25 lg:border-t-2 lg:border-dashed lg:border-white/25">
                  {departures.slice(0, DATES_SHOWN).map((departure) => {
                    const { experience, spotsLeft } = departure;
                    return (
                      <li key={departure.id}>
                        <Link
                          href={`${experiencePath(experience)}#fechas`}
                          className={`group ${boardRow} py-5 max-lg:grid max-lg:grid-cols-[1fr_auto] max-lg:gap-x-4 max-lg:gap-y-1`}
                        >
                          <span className="font-display text-[22px] whitespace-nowrap text-sol lg:text-2xl">
                            <span className="inline-block first-letter:uppercase">
                              {formatShortDay(departure.startsOn, locale)}
                            </span>
                          </span>
                          <span className="whitespace-nowrap max-lg:self-center max-lg:justify-self-end">
                            {formatTime(departure.startTime, locale)}
                          </span>
                          <span className="font-display text-xl leading-tight group-hover:underline max-lg:col-span-2 lg:text-[22px]">
                            {experience.title[locale]}
                          </span>
                          <span>{experience.guide.name}</span>
                          <span
                            className={`text-right font-bold ${spotsLeft === 0 ? "text-white/70" : ""}`}
                          >
                            {spotsText(spotsLeft, dict)}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : (
              <div className="py-8">
                <p className="font-display text-2xl leading-tight text-sol">
                  {t.board.emptyTitle}
                </p>
                <p className="mt-3 max-w-xl text-lg">{t.board.emptyBody}</p>
              </div>
            )}
            {experiences.length > 0 && (
              <Link
                href={`/${locale}/tours`}
                className="mt-2 inline-flex min-h-11 items-center font-bold underline underline-offset-4 hover:text-sol"
              >
                {t.board.seeAll}
              </Link>
            )}
      </Opening>

      {guides.length > 0 && (
        <section id="guias" className="bg-crema py-14 md:py-20">
          <div className={container}>
            <h2 className="max-w-3xl font-display text-[clamp(2.1rem,4.8vw,3.75rem)] leading-[1.04] text-balance">
              {t.guidesTitle}
            </h2>
            <ul className="mt-8 grid gap-7 sm:grid-cols-2 md:mt-12 lg:grid-cols-3">
              {guides.map(({ guide, href }) => (
                <li key={guide.id}>
                  <Link
                    href={href}
                    className="group flex h-full flex-col overflow-hidden rounded-2xl border-4 border-bosque bg-white"
                  >
                    <span className="relative block aspect-[6/5] bg-verde">
                      {guide.photoUrl && (
                        <Image
                          src={guide.photoUrl}
                          alt=""
                          fill
                          sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
                          className="object-cover"
                        />
                      )}
                    </span>
                    <span className="block p-6">
                      <span className="block font-display text-2xl leading-tight group-hover:underline">
                        {guide.name}
                      </span>
                      <span className="mt-1 block font-bold text-verde">
                        {t.guideFrom.replace(
                          "{town}",
                          getTownName(guide.townSlug),
                        )}
                      </span>
                      <span className="mt-3 line-clamp-3 text-lg leading-snug">
                        {guide.bio[locale]}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {usedTowns.length > 0 && (
        <section className="bg-rios text-white">
          <div className="mx-auto grid w-full max-w-[1160px] md:grid-cols-2 md:items-center md:gap-14 md:px-8">
            <div className="relative h-[340px] md:h-[560px]">
              <Image
                src="/landing/foto1.jpg"
                alt={t.townsPhotoAlt}
                fill
                sizes="(min-width: 768px) 550px, 100vw"
                className="object-cover"
              />
            </div>
            <div className="px-5 py-11 sm:px-8 md:px-0">
              <h2 className="font-display text-[clamp(2.1rem,4.8vw,3.75rem)] leading-[1.04] text-balance">
                {t.townsTitle}
              </h2>
              <ul className="mt-8">
                {usedTowns.map((town) => (
                  <li key={town.slug} className="border-t-2 border-white/35">
                    <Link
                      href={`/${locale}/tours?city=${town.slug}`}
                      className="group flex min-h-16 items-center justify-between gap-4 py-3 font-bold"
                    >
                      <span className="font-display text-2xl font-normal group-hover:underline">
                        {town.name}
                      </span>
                      <span className="shrink-0">
                        {outingsText(town.outings)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      <section className="bg-sol py-14 md:py-20">
        <p
          className={`${container} font-display text-[clamp(1.75rem,4vw,3.25rem)] leading-[1.36]`}
        >
          {t.howBefore}{" "}
          <span className="rounded-lg bg-verde box-decoration-clone px-[0.22em] text-white">
            {t.howHighlight}
          </span>{" "}
          {t.howAfter}
        </p>
      </section>
    </AppShell>
  );
}

// The headline and the departure board, shared with the loading screen so
// nothing moves when the dates arrive.
function Opening({
  t,
  children,
}: {
  t: Dictionary["home"];
  children: React.ReactNode;
}) {
  return (
    <section className="bg-sol pt-10 md:pt-16">
      <div className={container}>
        <h1 className="max-w-5xl font-display text-[clamp(2.7rem,8.4vw,7rem)] leading-[1.02] text-balance">
          {t.title}
        </h1>
        <p className="mt-6 mb-10 max-w-xl text-xl font-medium md:text-[22px]">
          {t.subtitle}
        </p>
      </div>

      <div id="salidas" className={`${container} max-md:px-0`}>
        <div className="bg-bosque px-5 pt-3 pb-6 text-white md:rounded-t-2xl md:px-8">
          <h2 className="sr-only">{t.board.title}</h2>
          {children}
        </div>
      </div>
    </section>
  );
}

export function HomeLoading({
  locale,
  dict,
  notice,
}: {
  locale: Locale;
  dict: Dictionary;
  notice?: React.ReactNode;
}) {
  const bar = "block h-5 rounded-md bg-white/30";
  return (
    <AppShell locale={locale} dict={dict} loading>
      {notice}
      <Opening t={dict.home}>
        <p role="status" className="pt-5 pb-1 text-lg font-bold">
          {dict.loading.outings}
        </p>
        <div
          aria-hidden
          className="divide-y-2 divide-dashed divide-white/25"
        >
          {["w-4/5", "w-3/5", "w-3/4", "w-2/3"].map((width) => (
            <div
              key={width}
              className={`${boardRow} py-5 max-lg:grid max-lg:grid-cols-[1fr_auto] max-lg:gap-x-4 max-lg:gap-y-2.5`}
            >
              <span className={`${bar} w-28`} />
              <span className={`${bar} w-16 max-lg:justify-self-end`} />
              <span className={`${bar} ${width} max-lg:col-span-2`} />
              <span className={`${bar} w-24`} />
              <span className={`${bar} w-28 justify-self-end`} />
            </div>
          ))}
        </div>
      </Opening>
    </AppShell>
  );
}
