import Image from "next/image";
import Link from "next/link";
import { getTownName } from "@/data/catalog";
import type { Experience } from "@/lib/catalog";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { formatUSD } from "@/lib/money";
import GuideAvatar from "./GuideAvatar";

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

  return (
    <Link
      href={`/${locale}/experiencias/${experience.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border-4 border-bosque bg-white"
    >
      <span className="relative block aspect-[3/2] bg-verde">
        {experience.photoUrl && (
          <Image
            src={experience.photoUrl}
            alt=""
            fill
            sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
            className="object-cover"
          />
        )}
      </span>
      <span className="flex flex-1 flex-col p-6">
        <span className="flex items-center gap-3 font-bold">
          <GuideAvatar name={guide.name} photoUrl={guide.photoUrl} size={44} />
          {dict.catalog.with.replace("{guide}", guide.name)}
        </span>
        <span className="mt-4 block font-display text-2xl leading-tight group-hover:underline">
          {experience.title[locale]}
        </span>
        <span className="mt-3 block text-lg leading-snug">
          {experience.shortDescription[locale]}
        </span>
        <span className="mt-auto flex items-end justify-between gap-3 pt-5 font-bold">
          <span className="text-verde">{getTownName(experience.townSlug)}</span>
          <span>
            {formatUSD(experience.priceUSD)} {dict.experience.perPerson}
          </span>
        </span>
      </span>
    </Link>
  );
}
