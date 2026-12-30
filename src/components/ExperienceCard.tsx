import Image from "next/image";
import Link from "next/link";
import { getCategory, getTownName } from "@/data/catalog";
import type { Experience } from "@/lib/catalog";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { formatUSD } from "@/lib/money";
import { brandColorClasses } from "@/lib/colors";
import GuideAvatar from "./GuideAvatar";
import ExperienceCardActions from "./ExperienceCardActions";

export default function ExperienceCard({
  experience,
  locale,
  dict,
}: {
  experience: Experience;
  locale: Locale;
  dict: Dictionary;
}) {
  const { guide } = experience;
  const category = getCategory(experience.categorySlug);
  const color = brandColorClasses[category.color];
  const detailPath = `/${locale}/experiencias/${experience.slug}`;

  return (
    <Link
      href={detailPath}
      className="group flex flex-col overflow-hidden rounded-2xl border border-bosque/10 bg-white shadow-sm transition-shadow hover:shadow-lg"
    >
      <div className={`relative h-40 ${color.bg}`}>
        {experience.photoUrl && (
          <Image
            src={experience.photoUrl}
            alt=""
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover"
          />
        )}

        <ExperienceCardActions
          slug={experience.slug}
          shareTitle={experience.title[locale]}
          sharePath={detailPath}
          labels={{
            addToFavorites: dict.experience.addToFavorites,
            removeFromFavorites: dict.experience.removeFromFavorites,
            share: dict.experience.share,
            linkCopied: dict.experience.linkCopied,
          }}
        />

        <span className="absolute bottom-3 left-3 rounded-full border-2 border-white shadow">
          <GuideAvatar name={guide.name} photoUrl={guide.photoUrl} size={40} />
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-5">
        <p className="flex items-center gap-1 text-xs font-semibold text-bosque/50">
          <span aria-hidden>📍</span> {getTownName(experience.townSlug)}
          <span className="text-bosque/30">·</span>
          <span className={color.text}>{category.name[locale]}</span>
        </p>
        <h3 className="font-heading text-lg font-bold text-bosque group-hover:text-verde">
          {experience.title[locale]}
        </h3>
        <p className="text-sm text-bosque/70">
          {experience.shortDescription[locale]}
        </p>
        <p className="text-sm text-bosque/60">
          {dict.home.guidedBy}{" "}
          <span className="font-semibold text-bosque">{guide.name}</span>
        </p>

        <div className="mt-auto flex items-end justify-between pt-3">
          <p className="text-sm text-bosque/60">
            <span className="font-heading text-xl font-bold text-bosque">
              {formatUSD(experience.priceUSD)}
            </span>{" "}
            / {dict.experience.personUnit}
          </p>
          <span className="rounded-full bg-bosque px-4 py-2 text-xs font-semibold text-white transition-colors group-hover:bg-verde">
            {dict.experience.viewDetails}
          </span>
        </div>
      </div>
    </Link>
  );
}
