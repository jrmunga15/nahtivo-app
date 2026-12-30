import type { Locale } from "@/lib/i18n/config";

const languageTags: Record<Locale, string> = { es: "es-SV", en: "en-US" };

// The server runs in UTC, where it is already tomorrow during a Salvadoran
// evening, so "today" must always be asked for in local time.
export const todayInElSalvador = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/El_Salvador",
  }).format(new Date());

// Dates and times from the calendar are already local: read them as UTC and
// print them as UTC so nothing shifts them.
export function formatDay(day: string, locale: Locale) {
  return new Intl.DateTimeFormat(languageTags[locale], {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${day}T00:00:00Z`));
}

// "sáb 9 ene", for lists where the day has to fit in a narrow column.
export function formatShortDay(day: string, locale: Locale) {
  return new Intl.DateTimeFormat(languageTags[locale], {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  })
    .format(new Date(`${day}T00:00:00Z`))
    .replace(/[,.]/g, "");
}

const print = (
  day: string,
  locale: Locale,
  options: Intl.DateTimeFormatOptions,
) =>
  new Intl.DateTimeFormat(languageTags[locale], {
    ...options,
    timeZone: "UTC",
  }).format(new Date(`${day}T00:00:00Z`));

// "sáb", "9" and "ene" apart, for the day buttons.
export const shortDayParts = (day: string, locale: Locale) => ({
  weekday: print(day, locale, { weekday: "short" }).replace(".", ""),
  number: print(day, locale, { day: "numeric" }),
  month: print(day, locale, { month: "short" }).replace(".", ""),
});

// "9 de enero"
export const formatDayAndMonth = (day: string, locale: Locale) =>
  print(day, locale, { day: "numeric", month: "long" });

// "sábado 9", or "Saturday, Jan 9" in English, where the number alone is odd.
export const formatDayName = (day: string, locale: Locale) =>
  locale === "es"
    ? `${print(day, locale, { weekday: "long" })} ${Number(day.slice(8))}`
    : print(day, locale, { weekday: "long", month: "short", day: "numeric" });

export function formatTime(time: string, locale: Locale) {
  return new Intl.DateTimeFormat(languageTags[locale], {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(`1970-01-01T${time}Z`));
}

// El Salvador is UTC-6 all year.
export const startsAt = (day: string, time: string) =>
  new Date(`${day}T${time}-06:00`);

const toLocal = (moment: Date) =>
  new Date(moment.getTime() - 6 * 3_600_000).toISOString();

export const localTime = (moment: Date, locale: Locale) =>
  formatTime(toLocal(moment).slice(11, 19), locale);

export function formatMoment(moment: Date, locale: Locale) {
  const local = toLocal(moment);
  return `${formatDay(local.slice(0, 10), locale)}, ${formatTime(local.slice(11, 19), locale)}`;
}
