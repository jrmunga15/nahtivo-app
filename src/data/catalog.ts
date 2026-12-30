import type { Locale } from "@/lib/i18n/config";

// Fixed choices offered in the admin forms. Guides and experiences themselves
// live in the database.

export type LocalizedText = Record<Locale, string>;
export type LocalizedList = Record<Locale, string[]>;

export type BrandColor = "bosque" | "verde" | "rios" | "sol" | "tronco";

export type Category = {
  slug: string;
  name: LocalizedText;
  emoji: string;
  image: string;
  color: BrandColor;
};

export const categories: Category[] = [
  {
    slug: "naturaleza",
    name: { es: "Naturaleza", en: "Nature" },
    emoji: "🥾",
    image: "/experiences/sendero-el-imposible.jpg",
    color: "verde",
  },
  {
    slug: "volcanes",
    name: { es: "Volcanes", en: "Volcanoes" },
    emoji: "🌋",
    image: "/experiences/laguna-verde-trek.jpg",
    color: "bosque",
  },
  {
    slug: "cultura",
    name: { es: "Cultura", en: "Culture" },
    emoji: "🖼️",
    image: "/experiences/murales-arte-ataco.jpg",
    color: "sol",
  },
  {
    slug: "aguas-termales",
    name: { es: "Aguas termales", en: "Hot springs" },
    emoji: "♨️",
    image: "/experiences/ausoles-santa-teresa.jpg",
    color: "rios",
  },
  {
    slug: "cafe",
    name: { es: "Café", en: "Coffee" },
    emoji: "☕",
    image: "/experiences/ruta-del-cafe-apaneca.jpg",
    color: "tronco",
  },
  {
    slug: "cascadas",
    name: { es: "Cascadas", en: "Waterfalls" },
    emoji: "💦",
    image: "/experiences/siete-cascadas-tacuba.jpg",
    color: "verde",
  },
  {
    slug: "aventura",
    name: { es: "Aventura", en: "Adventure" },
    emoji: "🚡",
    image: "/experiences/tirolesa-apaneca.jpg",
    color: "bosque",
  },
  {
    slug: "cuatrimotos",
    name: { es: "Cuatrimotos", en: "ATV tours" },
    emoji: "🏍️",
    image: "/experiences/cuatrimoto-laguna-verde-apaneca.jpg",
    color: "tronco",
  },
  {
    slug: "surf",
    name: { es: "Surf", en: "Surf" },
    emoji: "🏄",
    image: "/experiences/surf-barra-de-santiago.jpg",
    color: "rios",
  },
  {
    slug: "patrimonio",
    name: { es: "Patrimonio", en: "Heritage" },
    emoji: "⛪",
    image: "/experiences/patrimonio-ahuachapan.jpg",
    color: "sol",
  },
];

export const towns = [
  { slug: "ahuachapan", name: "Ahuachapán" },
  { slug: "apaneca", name: "Apaneca" },
  { slug: "atiquizaya", name: "Atiquizaya" },
  { slug: "barra-de-santiago", name: "Barra de Santiago" },
  { slug: "ataco", name: "Concepción de Ataco" },
  { slug: "el-refugio", name: "El Refugio" },
  { slug: "guaymango", name: "Guaymango" },
  { slug: "jujutla", name: "Jujutla" },
  { slug: "san-francisco-menendez", name: "San Francisco Menéndez" },
  { slug: "san-lorenzo", name: "San Lorenzo" },
  { slug: "san-pedro-puxtla", name: "San Pedro Puxtla" },
  { slug: "tacuba", name: "Tacuba" },
  { slug: "turin", name: "Turín" },
];

export const getCategory = (slug: string) =>
  categories.find((c) => c.slug === slug) ?? categories[0];

export const getTownName = (slug: string) =>
  towns.find((t) => t.slug === slug)?.name ?? slug;
