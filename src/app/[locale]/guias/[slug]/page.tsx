import { notFound } from "next/navigation";
import { isValidLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getGuide, getPublishedExperiences } from "@/lib/catalog";
import AppShell from "@/components/AppShell";
import DraftNotice from "@/components/DraftNotice";
import ExperienceCard from "@/components/ExperienceCard";
import GuideIntro from "@/components/GuideIntro";

export default async function GuidePage({
  params,
}: PageProps<"/[locale]/guias/[slug]">) {
  const { locale, slug } = await params;
  if (!isValidLocale(locale)) notFound();

  const guide = await getGuide(slug);
  if (!guide) notFound();

  const dict = await getDictionary(locale);
  const t = dict.guide;
  const experiences = await getPublishedExperiences({ guideId: guide.id });

  const facts = [
    guide.yearsExperience !== null && {
      label: t.yearsGuiding,
      value: String(guide.yearsExperience),
    },
    guide.languages.length > 0 && {
      label: t.languages,
      value: guide.languages.join(", "),
    },
    guide.specialties[locale].length > 0 && {
      label: t.specialties,
      value: guide.specialties[locale].join(", "),
    },
  ].filter((fact) => fact !== false);

  return (
    <AppShell locale={locale} dict={dict}>
      {guide.status === "draft" && <DraftNotice />}

      <GuideIntro guide={guide} locale={locale} dict={dict}>
        {facts.length > 0 && (
          <dl className="mt-8 max-w-xl divide-y-2 divide-bosque/25 border-y-2 border-bosque/25 text-lg">
            {facts.map((fact) => (
              <div
                key={fact.label}
                className="grid grid-cols-[2fr_3fr] gap-4 py-3"
              >
                <dt>{fact.label}</dt>
                <dd className="font-bold">{fact.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </GuideIntro>

      {experiences.length > 0 && (
        <section className="bg-crema py-14 md:py-20">
          <div className="mx-auto w-full max-w-[1160px] px-5 sm:px-8">
            <h2 className="font-display text-[clamp(1.9rem,3.8vw,3rem)] leading-[1.05] text-balance">
              {t.experiencesOffered}
            </h2>
            <ul className="mt-8 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
              {experiences.map((experience) => (
                <li key={experience.id}>
                  <ExperienceCard
                    experience={experience}
                    locale={locale}
                    dict={dict}
                  />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </AppShell>
  );
}
