import type { Locale } from "@/lib/i18n/config";

// Fixed choices offered in the admin forms. Guides and experiences themselves
// live in the database.

export type LocalizedText = Record<Locale, string>;
export type LocalizedList = Record<Locale, string[]>;

export type Category = {
  slug: string;
  name: LocalizedText;
  emoji: string;
};

export const categories: Category[] = [
  {
    slug: "naturaleza",
    name: { es: "Naturaleza", en: "Nature" },
    emoji: "🥾",
  },
  {
    slug: "volcanes",
    name: { es: "Volcanes", en: "Volcanoes" },
    emoji: "🌋",
  },
  {
    slug: "cultura",
    name: { es: "Cultura", en: "Culture" },
    emoji: "🖼️",
  },
  {
    slug: "aguas-termales",
    name: { es: "Aguas termales", en: "Hot springs" },
    emoji: "♨️",
  },
  {
    slug: "cafe",
    name: { es: "Café", en: "Coffee" },
    emoji: "☕",
  },
  {
    slug: "cascadas",
    name: { es: "Cascadas", en: "Waterfalls" },
    emoji: "💦",
  },
  {
    slug: "aventura",
    name: { es: "Aventura", en: "Adventure" },
    emoji: "🚡",
  },
  {
    slug: "cuatrimotos",
    name: { es: "Cuatrimotos", en: "ATV tours" },
    emoji: "🏍️",
  },
  {
    slug: "surf",
    name: { es: "Surf", en: "Surf" },
    emoji: "🏄",
  },
  {
    slug: "patrimonio",
    name: { es: "Patrimonio", en: "Heritage" },
    emoji: "⛪",
  },
];

export const towns = [
  { slug: "ahuachapan", name: "Ahuachapán" },
  { slug: "apaneca", name: "Apaneca" },
  { slug: "atiquizaya", name: "Atiquizaya" },
  { slug: "barra-de-santiago", name: "Barra de Santiago" },
  { slug: "ataco", name: "Ataco" },
  { slug: "el-refugio", name: "El Refugio" },
  { slug: "guaymango", name: "Guaymango" },
  { slug: "jujutla", name: "Jujutla" },
  { slug: "san-francisco-menendez", name: "San Francisco Menéndez" },
  { slug: "san-lorenzo", name: "San Lorenzo" },
  { slug: "san-pedro-puxtla", name: "San Pedro Puxtla" },
  { slug: "tacuba", name: "Tacuba" },
  { slug: "turin", name: "Turín" },
];

export const getTownName = (slug: string) =>
  towns.find((t) => t.slug === slug)?.name ?? slug;
