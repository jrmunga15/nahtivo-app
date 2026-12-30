"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { MouseEvent } from "react";
import {
  dayGrid,
  dayTile,
  outingCard,
  outingsTitle,
} from "@/components/outing-styles";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { spotsText } from "@/lib/spots";

// Dates arrive already written, because browsers print them slightly
// differently from the server.
export type OutingDay = {
  id: string;
  weekday: string;
  number: string;
  month: string;
  // "sábado, 9 de enero" for sentences, "sábado 9" for titles and buttons.
  long: string;
  short: string;
};

export type Outing = {
  id: string;
  href: string;
  town: string;
  title: string;
  guide: string;
  guideFrom: string;
  quote: string;
  photoUrl: string | null;
  price: string;
  facts: string[];
  dates: {
    id: string;
    day: string;
    startsAt: string;
    label: string;
    dayAndMonth: string;
    time: string;
    spotsLeft: number;
  }[];
};

const DAYS_SHOWN = 7;
const DATES_SHOWN = 3;

const container = "mx-auto w-full max-w-[1160px] px-5 sm:px-8";
const textLink =
  "inline-flex min-h-11 items-center text-lg font-bold underline underline-offset-4";

// Every choice is a real address, so it can be shared and the back button
// works, but picking one answers at once without asking the server.
export default function OutingsBrowser({
  basePath,
  days,
  towns,
  outings,
  dict,
}: {
  basePath: string;
  days: OutingDay[];
  towns: { slug: string; name: string }[];
  outings: Outing[];
  dict: Dictionary;
}) {
  const t = dict.catalog;
  const search = useSearchParams();
  // An old link can name a day that already passed: then it shows everything.
  const day = days.find((d) => d.id === search.get("dia"));
  const town = towns.find((c) => c.slug === search.get("city"));
  const showAllDays = search.has("mas");

  const pick = (next: { dia?: string; city?: string; mas?: string }) => {
    const query = new URLSearchParams(
      Object.entries(next).filter((entry) => entry[1] !== undefined),
    ).toString();
    const href = query ? `${basePath}?${query}` : basePath;
    return {
      href,
      onClick: (event: MouseEvent) => {
        // Let "open in a new tab" work as always.
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        window.history.pushState(null, "", href);
      },
    };
  };
  const mas = showAllDays ? "1" : undefined;

  const inTown = outings.filter((o) => !town || o.town === town.slug);
  const shown = inTown
    .filter((o) => !day || o.dates.some((d) => d.day === day.id))
    .sort((a, b) => order(a, day?.id).localeCompare(order(b, day?.id)));

  const townDays = days.filter(
    (d) =>
      d.id === day?.id ||
      inTown.some((o) => o.dates.some((date) => date.day === d.id)),
  );
  // Never hides just one day behind the button, nor the one already chosen.
  const allDays =
    showAllDays ||
    townDays.length <= DAYS_SHOWN + 1 ||
    (day && townDays.indexOf(day) >= DAYS_SHOWN);

  // For a day with nothing in that town: the next one with places, or if there
  // is none after it, the last one before.
  const openDays = days.filter((d) =>
    inTown.some((o) =>
      o.dates.some((date) => date.day === d.id && date.spotsLeft > 0),
    ),
  );
  const closest =
    day && (openDays.find((d) => d.id > day.id) ?? openDays.at(-1));

  const title =
    days.length === 0
      ? dict.booking.noDatesTitle
      : town && !day
        ? t.inTown.replace("{town}", town.name)
        : t.title;

  return (
    <>
      <section className="bg-sol py-8 md:py-16">
        <div className={container}>
          <h1 className={outingsTitle}>{title}</h1>
          {days.length === 0 && (
            <p className="mt-4 max-w-xl text-xl">{dict.home.board.emptyBody}</p>
          )}
          {townDays.length > 0 && (
            <nav aria-label={t.dayLabel}>
              <ul className={dayGrid}>
                {townDays
                  .slice(0, allDays ? undefined : DAYS_SHOWN)
                  .map((d) => {
                    const active = d === day;
                    return (
                      <li key={d.id}>
                        <a
                          {...pick({
                            dia: active ? undefined : d.id,
                            city: town?.slug,
                            mas,
                          })}
                          aria-current={active ? "true" : undefined}
                          className={`${dayTile} ${
                            active
                              ? "bg-bosque text-white"
                              : "bg-white hover:bg-crema"
                          }`}
                        >
                          <span className="sr-only">{d.long}</span>
                          <span aria-hidden className="first-letter:uppercase">
                            {d.weekday}
                          </span>
                          <span
                            aria-hidden
                            className={`font-display text-3xl leading-none font-normal md:text-4xl md:leading-none ${active ? "text-sol" : ""}`}
                          >
                            {d.number}
                          </span>
                          <span aria-hidden>{d.month}</span>
                        </a>
                      </li>
                    );
                  })}
                {!allDays && (
                  <li>
                    <a
                      {...pick({ dia: day?.id, city: town?.slug, mas: "1" })}
                      className={`${dayTile} bg-white px-1 underline underline-offset-4 hover:bg-crema`}
                    >
                      {t.moreDays}
                    </a>
                  </li>
                )}
              </ul>
            </nav>
          )}
          {towns.length > 1 && (
            <nav aria-label={t.townLabel}>
              <ul className="mt-3.5 flex flex-wrap gap-x-5 gap-y-1">
                {towns.map((c) => {
                  const active = c === town;
                  return (
                    <li key={c.slug}>
                      <a
                        {...pick({
                          dia: day?.id,
                          city: active ? undefined : c.slug,
                          mas,
                        })}
                        aria-current={active ? "true" : undefined}
                        className={
                          active
                            ? "inline-flex min-h-11 items-center rounded-lg bg-bosque px-3.5 text-lg font-bold text-white"
                            : textLink
                        }
                      >
                        {c.name}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>
          )}
          {(day || town) && (
            <a {...pick({})} className={`mt-1 ${textLink}`}>
              {t.seeAll}
            </a>
          )}
        </div>
      </section>

      <section className="flex-1 bg-crema py-8 md:py-16">
        <div className={container}>
          <h2 role="status" className="sr-only">
            {shown.length === 1
              ? t.oneShown
              : t.shown.replace("{count}", String(shown.length))}
          </h2>
          {shown.length > 0 ? (
            <ul className="grid gap-6 md:gap-7">
              {shown.map((outing, index) => (
                <li key={outing.id}>
                  <OutingCard
                    outing={outing}
                    day={day?.id}
                    first={index === 0}
                    dict={dict}
                  />
                </li>
              ))}
            </ul>
          ) : (
            day &&
            town && (
              <div className="max-w-xl">
                <p className="font-display text-[28px] leading-tight text-balance md:text-4xl">
                  {t.noneThatDay
                    .replace("{day}", day.short)
                    .replace("{town}", town.name)}
                </p>
                {closest && (
                  <p className="mt-3 text-xl">
                    {t.closest.replace("{day}", closest.long)}
                  </p>
                )}
                <a
                  {...pick({ dia: closest?.id, city: town.slug, mas })}
                  className="mt-6 flex min-h-14 max-w-[420px] items-center justify-center rounded-xl bg-verde px-6 text-center font-display text-xl text-white hover:bg-bosque"
                >
                  {closest
                    ? t.seeDay.replace("{day}", closest.short)
                    : t.inTown.replace("{town}", town.name)}
                </a>
                <a
                  {...pick({ dia: day.id, mas })}
                  className={`mt-3 ${textLink}`}
                >
                  {t.othersThatDay.replace("{day}", day.short)}
                </a>
              </div>
            )
          )}
        </div>
      </section>
    </>
  );
}

// By the chosen day's hour, or by the next date. Without dates, last.
const order = (outing: Outing, day?: string) =>
  (day ? outing.dates.find((d) => d.day === day) : outing.dates[0])
    ?.startsAt ?? "z";

function OutingCard({
  outing,
  day,
  first,
  dict,
}: {
  outing: Outing;
  day?: string;
  first: boolean;
  dict: Dictionary;
}) {
  const t = dict.catalog;
  const dates = day
    ? outing.dates.filter((d) => d.day === day)
    : outing.dates.slice(0, DATES_SHOWN);
  const rest = outing.dates.filter((d) => !dates.includes(d));
  const dateHref = (id: string) => `${outing.href}?fecha=${id}#fechas`;
  const boardLink = `${textLink} hover:text-sol`;

  return (
    <article className={outingCard}>
      <div className="relative h-[200px] bg-verde sm:h-[300px] lg:h-auto lg:min-h-[300px]">
        {outing.photoUrl && (
          <Image
            src={outing.photoUrl}
            alt={outing.guide}
            fill
            preload={first}
            sizes="(min-width: 1024px) 280px, 100vw"
            className="object-cover object-[50%_25%]"
          />
        )}
      </div>
      <div className="p-5 lg:p-7">
        <p className="text-lg font-bold text-verde">{outing.guideFrom}</p>
        {outing.quote && (
          <p className="mt-2 line-clamp-4 text-xl leading-snug">
            “{outing.quote}”
          </p>
        )}
        <h3 className="mt-4 font-display text-[25px] leading-tight text-balance lg:text-3xl lg:leading-tight">
          <Link
            href={outing.href}
            className="underline decoration-[3px] underline-offset-[5px] hover:text-verde"
          >
            {outing.title}
          </Link>
        </h3>
        <p className="mt-3 text-lg">
          <strong className="text-[22px]">{outing.price}</strong>{" "}
          {[dict.experience.perPerson, ...outing.facts].join(" · ")}
        </p>
      </div>
      <div className="bg-bosque px-5 pt-1 pb-3 text-white lg:px-7 lg:pt-3">
        {outing.dates.length === 0 ? (
          <>
            <p className="pt-4 font-display text-[21px] leading-tight text-sol">
              {t.notOpenYet}
            </p>
            <p className="mt-2 text-lg">{t.meanwhile}</p>
            <Link href={outing.href} className={boardLink}>
              {t.seeOuting}
            </Link>
          </>
        ) : (
          <ul className="divide-y-2 divide-dashed divide-white/30">
            {dates.map((date) => {
              const open = date.spotsLeft > 0;
              const content = (
                <>
                  <span>
                    <span
                      className={`block font-display text-[21px] leading-snug first-letter:uppercase ${open ? "text-sol" : ""}`}
                    >
                      {date.label}
                    </span>
                    {date.time}
                  </span>
                  <span className="text-right">
                    {open && (
                      <span className="block font-bold underline underline-offset-4 group-hover:text-sol">
                        {t.book}
                      </span>
                    )}
                    <span className={open ? "" : "font-bold"}>
                      {spotsText(date.spotsLeft, dict)}
                    </span>
                  </span>
                </>
              );
              const row =
                "flex min-h-[76px] items-center justify-between gap-3 py-3 text-lg leading-snug";
              return (
                <li key={date.id}>
                  {open ? (
                    <Link href={dateHref(date.id)} className={`group ${row}`}>
                      {content}
                    </Link>
                  ) : (
                    <div className={`${row} text-white/80`}>{content}</div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {rest.length === 1 && rest[0].spotsLeft > 0 ? (
          <Link href={dateHref(rest[0].id)} className={boardLink}>
            {t.alsoOn.replace("{day}", rest[0].dayAndMonth)}
          </Link>
        ) : (
          rest.length > 0 && (
            <Link href={`${outing.href}#fechas`} className={boardLink}>
              {dict.booking.showAllDates.replace(
                "{count}",
                String(outing.dates.length),
              )}
            </Link>
          )
        )}
      </div>
    </article>
  );
}
