import "server-only";
import { cache } from "react";
import { createServerSupabaseClient } from "./supabase-server";
import type { LocalizedList, LocalizedText } from "@/data/catalog";

export type Status = "draft" | "published";
export type Difficulty = "easy" | "moderate" | "challenging";

export type GuideRow = {
  id: string;
  slug: string;
  status: Status;
  name: string;
  town_slug: string;
  photo_url: string | null;
  years_experience: number | null;
  languages: string[];
  bio_es: string | null;
  bio_en: string | null;
  specialties_es: string[];
  specialties_en: string[];
};

export type ExperienceRow = {
  id: string;
  slug: string;
  status: Status;
  guide_id: string;
  category_slug: string;
  town_slug: string;
  title_es: string;
  title_en: string | null;
  short_description_es: string | null;
  short_description_en: string | null;
  description_es: string | null;
  description_en: string | null;
  meeting_point_es: string | null;
  meeting_point_en: string | null;
  highlights_es: string[];
  highlights_en: string[];
  includes_es: string[];
  includes_en: string[];
  photo_url: string | null;
  price_usd: number | null;
  duration_hours: number | null;
  group_size_max: number | null;
  difficulty: Difficulty;
};

export type Guide = {
  id: string;
  slug: string;
  status: Status;
  name: string;
  townSlug: string;
  photoUrl: string | null;
  yearsExperience: number | null;
  languages: string[];
  bio: LocalizedText;
  specialties: LocalizedList;
};

export type Departure = {
  id: string;
  startsOn: string;
  startTime: string;
  spotsLeft: number;
};

export type Experience = {
  id: string;
  slug: string;
  status: Status;
  categorySlug: string;
  townSlug: string;
  title: LocalizedText;
  shortDescription: LocalizedText;
  description: LocalizedText;
  meetingPoint: LocalizedText;
  highlights: LocalizedList;
  includes: LocalizedList;
  photoUrl: string | null;
  priceUSD: number;
  durationHours: number;
  groupSizeMax: number;
  difficulty: Difficulty;
  guide: Guide;
};

// English is optional in the admin panel: fall back to Spanish.
const text = (es: string | null, en: string | null): LocalizedText => ({
  es: es ?? "",
  en: en ?? es ?? "",
});
const list = (es: string[], en: string[]): LocalizedList => ({
  es,
  en: en.length > 0 ? en : es,
});

function toGuide(row: GuideRow): Guide {
  return {
    id: row.id,
    slug: row.slug,
    status: row.status,
    name: row.name,
    townSlug: row.town_slug,
    photoUrl: row.photo_url,
    yearsExperience: row.years_experience,
    languages: row.languages,
    bio: text(row.bio_es, row.bio_en),
    specialties: list(row.specialties_es, row.specialties_en),
  };
}

function toExperience(row: ExperienceRow & { guide: GuideRow }): Experience {
  return {
    id: row.id,
    slug: row.slug,
    status: row.status,
    categorySlug: row.category_slug,
    townSlug: row.town_slug,
    title: text(row.title_es, row.title_en),
    shortDescription: text(row.short_description_es, row.short_description_en),
    description: text(row.description_es, row.description_en),
    meetingPoint: text(row.meeting_point_es, row.meeting_point_en),
    highlights: list(row.highlights_es, row.highlights_en),
    includes: list(row.includes_es, row.includes_en),
    photoUrl: row.photo_url,
    priceUSD: row.price_usd ?? 0,
    durationHours: row.duration_hours ?? 0,
    groupSizeMax: row.group_size_max ?? 0,
    difficulty: row.difficulty,
    guide: toGuide(row.guide),
  };
}

const withGuide = "*, guide:guides!inner(*)";

// Filters by status even though RLS already does it for the public: RLS also
// lets admins read drafts, and those must never appear in public lists.
export async function getPublishedExperiences(filter?: { guideId: string }) {
  const supabase = await createServerSupabaseClient();
  let query = supabase
    .from("experiences")
    .select(withGuide)
    .eq("status", "published")
    .eq("guide.status", "published")
    .order("created_at", { ascending: false });
  if (filter) query = query.eq("guide_id", filter.guideId);

  const { data, error } =
    await query.returns<(ExperienceRow & { guide: GuideRow })[]>();
  if (error) throw new Error(`Could not load experiences: ${error.message}`);
  return data.map(toExperience);
}

// Returns drafts too, but only to admins (RLS hides them from everyone else),
// which is what makes the preview link in /admin work.
// Cached per request: the page and its metadata both ask for it.
export const getExperience = cache(async (slug: string) => {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("experiences")
    .select(withGuide)
    .eq("slug", slug)
    .maybeSingle<ExperienceRow & { guide: GuideRow }>();
  if (error) throw new Error(`Could not load experience: ${error.message}`);
  return data && toExperience(data);
});

// Open dates from tomorrow on, with the places left in each.
export async function getDepartures(experienceId: string) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.rpc("upcoming_departures", {
    p_experience_id: experienceId,
  });
  if (error) throw new Error(`Could not load departures: ${error.message}`);
  const rows = data as {
    id: string;
    starts_on: string;
    start_time: string;
    spots_left: number;
  }[];
  return rows.map((row): Departure => ({
    id: row.id,
    startsOn: row.starts_on,
    startTime: row.start_time,
    spotsLeft: row.spots_left,
  }));
}

// The next dates across the whole catalog, soonest first.
export async function getNextDepartures(experiences: Experience[]) {
  const all = await Promise.all(
    experiences.map(async (experience) =>
      (await getDepartures(experience.id)).map((departure) => ({
        ...departure,
        experience,
      })),
    ),
  );
  return all
    .flat()
    .sort((a, b) =>
      `${a.startsOn} ${a.startTime}`.localeCompare(
        `${b.startsOn} ${b.startTime}`,
      ),
    );
}

export async function getGuide(slug: string) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("guides")
    .select("*")
    .eq("slug", slug)
    .maybeSingle<GuideRow>();
  if (error) throw new Error(`Could not load guide: ${error.message}`);
  return data && toGuide(data);
}

export const isPublic = (experience: Experience) =>
  experience.status === "published" && experience.guide.status === "published";
