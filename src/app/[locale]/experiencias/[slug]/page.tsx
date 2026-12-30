import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isValidLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getTownName } from "@/data/catalog";
import { getDepartures, getExperience, isPublic } from "@/lib/catalog";
import { formatDay, formatTime } from "@/lib/dates";
import { formatUSD } from "@/lib/money";
import { cancelRuleText, freeCancelUntil } from "@/lib/policy";
import { getCurrentUser } from "@/lib/account";
import AppShell from "@/components/AppShell";
import BookingForm from "@/components/BookingForm";
import DateSummary from "@/components/DateSummary";
import DraftNotice from "@/components/DraftNotice";
import ExperienceCardActions from "@/components/ExperienceCardActions";
import ExperienceSteps from "@/components/ExperienceSteps";
import GuideIntro from "@/components/GuideIntro";
import ScrollToHash from "@/components/ScrollToHash";
import Ticket from "@/components/Ticket";

// What WhatsApp and Google show when someone shares the link.
export async function generateMetadata({
  params,
}: PageProps<"/[locale]/experiencias/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isValidLocale(locale)) return {};
  const experience = await getExperience(slug);
  if (!experience) return {};

  const dict = await getDictionary(locale);
  const title = `${experience.title[locale]} ${dict.experience.with.replace("{guide}", experience.guide.name)}`;
  const description = experience.shortDescription[locale];
  const images = experience.photoUrl ? [experience.photoUrl] : undefined;

  return {
    title: `${title} | Nahtivo`,
    description,
    openGraph: {
      type: "website",
      siteName: "Nahtivo",
      title,
      description,
      images,
      locale: dict.meta.ogLocale,
      url: `/${locale}/experiencias/${slug}`,
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export default async function ExperiencePage({
  params,
}: PageProps<"/[locale]/experiencias/[slug]">) {
  const { locale, slug } = await params;
  if (!isValidLocale(locale)) notFound();

  const experience = await getExperience(slug);
  if (!experience) notFound();

  const { guide } = experience;
  const isDraft = !isPublic(experience);

  const dict = await getDictionary(locale);
  const t = dict.experience;
  const detailPath = `/${locale}/experiencias/${experience.slug}`;
  const [{ user, profile }, departures] = await Promise.all([
    getCurrentUser(),
    getDepartures(experience.id),
  ]);
  // Formatted here, not in the form: browsers print dates slightly
  // differently from the server, which breaks hydration.
  const dates = departures.map((departure) => ({
    id: departure.id,
    day: formatDay(departure.startsOn, locale),
    time: formatTime(departure.startTime, locale),
    spotsLeft: departure.spotsLeft,
    cancelRule: cancelRuleText(
      freeCancelUntil(departure.startsOn, departure.startTime),
      locale,
      dict,
    ),
  }));

  const count = (one: string, many: string, value: number) =>
    value === 1 ? one : many.replace("{count}", String(value));

  // A draft can still be missing any of these.
  const facts = [
    experience.durationHours > 0 &&
      count(t.oneHour, t.hours, experience.durationHours),
    experience.groupSizeMax > 0 &&
      count(t.onePerson, t.upToPeople, experience.groupSizeMax),
    dict.difficulty[experience.difficulty],
    getTownName(experience.townSlug),
  ].filter((fact) => fact !== false);

  const steps = experience.highlights[locale];
  const includes = experience.includes[locale];
  const sectionTitle =
    "font-display text-[clamp(1.9rem,3.8vw,3rem)] leading-[1.05] text-balance";

  return (
    <AppShell locale={locale} dict={dict}>
      <ScrollToHash />
      {isDraft && <DraftNotice />}

      <GuideIntro guide={guide} locale={locale} dict={dict}>
        <p className="mt-8 font-display text-[26px] leading-tight md:text-3xl">
          {experience.title[locale]}
        </p>
        <ul className="mt-4 flex flex-wrap gap-2.5">
          {facts.map((fact) => (
            <li
              key={fact}
              className="rounded-lg bg-bosque px-3.5 py-1.5 font-bold text-white"
            >
              {fact}
            </li>
          ))}
        </ul>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
          <a
            href="#fechas"
            className="inline-flex min-h-14 items-center rounded-xl bg-bosque px-7 font-display text-xl text-white hover:bg-verde"
          >
            {t.seeDates}
          </a>
          <p className="text-xl">
            <strong>{formatUSD(experience.priceUSD)}</strong> {t.perPerson}
          </p>
        </div>
      </GuideIntro>

      <section className="bg-crema py-14 md:py-20">
        <div className="mx-auto grid w-full max-w-[1160px] gap-10 px-5 sm:px-8 md:grid-cols-2 md:grid-rows-[auto_1fr] md:gap-x-16">
          <div>
            <h2 className={sectionTitle}>{t.dayTitle}</h2>
            <p className="mt-6 text-xl leading-relaxed whitespace-pre-line">
              {experience.description[locale]}
            </p>
          </div>
          {steps.length > 0 && (
            <div className="md:col-start-2 md:row-span-2 md:row-start-1">
              <ExperienceSteps steps={steps} />
            </div>
          )}
          <div className="space-y-10">
            <div>
              <h3 className="font-display text-2xl">{t.meetingPoint}</h3>
              <p className="mt-2 text-xl leading-relaxed whitespace-pre-line">
                {experience.meetingPoint[locale]}
              </p>
            </div>
            {includes.length > 0 && (
              <div>
                <h3 className="font-display text-2xl">{t.includes}</h3>
                <ul className="mt-3 list-disc space-y-1.5 pl-6 text-xl marker:text-verde">
                  {includes.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="relative h-[300px] bg-verde md:h-[520px]">
        {experience.photoUrl && (
          <Image
            src={experience.photoUrl}
            alt={experience.title[locale]}
            fill
            sizes="100vw"
            className="object-cover"
          />
        )}
        <ExperienceCardActions
          slug={experience.slug}
          shareTitle={experience.title[locale]}
          sharePath={detailPath}
          labels={{
            addToFavorites: t.addToFavorites,
            removeFromFavorites: t.removeFromFavorites,
            share: t.share,
            linkCopied: t.linkCopied,
          }}
        />
      </div>

      <section id="fechas" className="bg-crema py-14 md:py-20">
        <div className="mx-auto grid w-full max-w-[1160px] gap-8 px-5 sm:px-8 md:grid-cols-[1fr_minmax(0,520px)] md:gap-16">
          <div>
            <h2 className={sectionTitle}>{t.whenTitle}</h2>
            {dates.length > 0 && (
              <p className="mt-5 max-w-md text-xl leading-relaxed">
                {t.whenBody.replace("{guide}", guide.name)}
              </p>
            )}
            <Link
              href={`/${locale}/guias/${guide.slug}`}
              className="mt-4 inline-flex min-h-11 items-center text-lg font-bold text-verde underline underline-offset-4 hover:text-bosque"
            >
              {t.moreAboutGuide.replace("{guide}", guide.name)}
            </Link>
          </div>

          {isDraft ? null : dates.length === 0 ? (
            <Ticket>
              <p className="font-display text-2xl">
                {dict.booking.noDatesTitle}
              </p>
              <p className="mt-3 text-lg">
                {dict.booking.noDatesBody.replace("{guide}", guide.name)}
              </p>
            </Ticket>
          ) : user ? (
            <BookingForm
              experience={experience}
              locale={locale}
              dict={dict}
              dates={dates}
              account={{
                email: user.email ?? "",
                fullName: profile?.full_name ?? "",
                phone: profile?.phone ?? "",
              }}
            />
          ) : (
            <Ticket
              stub={
                <>
                  <p className="font-display text-2xl">
                    {dict.account.bookingGate.title}
                  </p>
                  <p className="mt-2 text-lg">
                    {dict.account.bookingGate.body}
                  </p>
                  <div className="mt-6 flex flex-col gap-3">
                    <Link
                      href={`/${locale}/cuenta/registro?redirect=${encodeURIComponent(detailPath)}`}
                      className="flex min-h-14 items-center justify-center rounded-xl bg-verde px-6 font-display text-xl text-white hover:bg-bosque"
                    >
                      {dict.account.bookingGate.signUpCta}
                    </Link>
                    <Link
                      href={`/${locale}/cuenta/ingresar?redirect=${encodeURIComponent(detailPath)}`}
                      className="flex min-h-14 items-center justify-center rounded-xl border-4 border-bosque px-6 font-display text-xl hover:bg-crema"
                    >
                      {dict.account.bookingGate.logInCta}
                    </Link>
                  </div>
                </>
              }
            >
              <p className="mb-2 font-display text-2xl">
                {dict.booking.nextDates}
              </p>
              <ul className="divide-y-2 divide-bosque/15">
                {dates.slice(0, 4).map((date) => (
                  <li key={date.id} className="py-3 text-lg">
                    <DateSummary date={date} dict={dict} />
                  </li>
                ))}
              </ul>
            </Ticket>
          )}
        </div>
      </section>
    </AppShell>
  );
}
