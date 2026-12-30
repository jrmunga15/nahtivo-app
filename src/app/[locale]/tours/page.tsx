import Link from "next/link";
import { notFound } from "next/navigation";
import { isValidLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { categories, towns } from "@/data/catalog";
import { getPublishedExperiences } from "@/lib/catalog";
import ExperienceCard from "@/components/ExperienceCard";
import AppShell from "@/components/AppShell";

export default async function ToursPage({
  params,
  searchParams,
}: PageProps<"/[locale]/tours">) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const { category, city } = await searchParams;
  const activeCategory = typeof category === "string" ? category : undefined;
  const activeCity = typeof city === "string" ? city : undefined;

  const dict = await getDictionary(locale);
  const experiences = await getPublishedExperiences();
  const usedCategories = categories.filter((c) =>
    experiences.some((e) => e.categorySlug === c.slug),
  );
  const usedTowns = towns.filter((t) =>
    experiences.some((e) => e.townSlug === t.slug),
  );

  const filteredExperiences = experiences.filter(
    (e) =>
      (!activeCategory || e.categorySlug === activeCategory) &&
      (!activeCity || e.townSlug === activeCity),
  );

  const buildHref = (next: { category?: string; city?: string }) => {
    const params = new URLSearchParams();
    const nextCategory = "category" in next ? next.category : activeCategory;
    const nextCity = "city" in next ? next.city : activeCity;
    if (nextCategory) params.set("category", nextCategory);
    if (nextCity) params.set("city", nextCity);
    const query = params.toString();
    return `/${locale}/tours${query ? `?${query}` : ""}`;
  };

  const filters = [
    {
      label: dict.catalog.cityFilterLabel,
      key: "city" as const,
      active: activeCity,
      options: usedTowns.map((c) => ({ slug: c.slug, name: c.name })),
    },
    {
      label: dict.catalog.categoryFilterLabel,
      key: "category" as const,
      active: activeCategory,
      options: usedCategories.map((c) => ({
        slug: c.slug,
        name: c.name[locale],
      })),
    },
  ];

  const pillClass = (active: boolean) =>
    `inline-flex min-h-11 items-center rounded-lg border-2 border-bosque px-4 font-bold ${
      active ? "bg-bosque text-white" : "hover:bg-white"
    }`;

  return (
    <AppShell locale={locale} dict={dict}>
      <section className="bg-sol py-10 md:py-14">
        <div className="mx-auto w-full max-w-[1160px] px-5 sm:px-8">
          <h1 className="font-display text-[clamp(1.9rem,6.4vw,4.75rem)] leading-[1.03] text-balance">
            {dict.catalog.title}
          </h1>
        </div>
      </section>

      <section className="flex-1 bg-crema py-10 md:py-14">
        <div className="mx-auto w-full max-w-[1160px] px-5 sm:px-8">
          {filters
            .filter((filter) => filter.options.length > 1 || filter.active)
            .map((filter) => (
              <nav key={filter.key} aria-label={filter.label} className="mb-6">
                <p className="mb-2 font-bold">{filter.label}</p>
                <ul className="flex flex-wrap gap-2">
                  {[
                    { slug: undefined, name: dict.catalog.allFilter },
                    ...filter.options,
                  ].map((option) => (
                    <li key={option.slug ?? "all"}>
                      <Link
                        href={buildHref({ [filter.key]: option.slug })}
                        aria-current={
                          option.slug === filter.active ? "true" : undefined
                        }
                        className={pillClass(option.slug === filter.active)}
                      >
                        {option.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}

          {filteredExperiences.length > 0 ? (
            <ul className="mt-10 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
              {filteredExperiences.map((experience) => (
                <li key={experience.id}>
                  <ExperienceCard
                    experience={experience}
                    locale={locale}
                    dict={dict}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-10 max-w-xl text-xl">
              {experiences.length > 0
                ? dict.catalog.noResults
                : dict.home.board.emptyBody}
            </p>
          )}
        </div>
      </section>
    </AppShell>
  );
}
