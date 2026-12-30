import Image from "next/image";
import type { Guide } from "@/lib/catalog";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { getTownName } from "@/data/catalog";

// The guide says hello before anything is offered. Opens both the guide's own
// page and each of their experiences.
export default function GuideIntro({
  guide,
  locale,
  dict,
  children,
}: {
  guide: Guide;
  locale: Locale;
  dict: Dictionary;
  children?: React.ReactNode;
}) {
  return (
    <section className="bg-sol">
      <div className="mx-auto grid w-full max-w-[1160px] gap-8 px-5 py-8 sm:px-8 md:grid-cols-[5fr_7fr] md:items-center md:gap-14 md:py-16">
        <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border-4 border-bosque bg-verde max-md:max-h-[430px] max-md:w-full">
          {guide.photoUrl && (
            <Image
              src={guide.photoUrl}
              alt={guide.name}
              fill
              preload
              sizes="(min-width: 768px) 450px, 100vw"
              className="object-cover"
            />
          )}
        </div>
        <div>
          <h1 className="font-display text-[clamp(2.4rem,5.4vw,4.5rem)] leading-[1.03] text-balance break-words">
            {dict.guide.hello
              .replace("{name}", guide.name)
              .replace("{town}", getTownName(guide.townSlug))}
          </h1>
          <p className="mt-6 max-w-xl text-xl leading-relaxed whitespace-pre-line">
            {guide.bio[locale]}
          </p>
          {children}
        </div>
      </div>
    </section>
  );
}
