"use server";

import { redirect } from "next/navigation";
import { categories, towns } from "@/data/catalog";
import { requireAdmin } from "@/lib/admin";
import type { Difficulty } from "@/lib/catalog";

export type FormState = { errors: Record<string, string> };

const REQUIRED = "Este campo es obligatorio";
const REQUIRED_TO_PUBLISH = "Completá este campo para publicar";
const SAVE_FAILED = "No se pudo guardar. Intentá de nuevo.";
const difficulties: Difficulty[] = ["easy", "moderate", "challenging"];

function reader(formData: FormData) {
  const text = (name: string) => {
    const value = formData.get(name);
    return typeof value === "string" && value.trim() ? value.trim() : null;
  };
  return {
    text,
    lines: (name: string) =>
      (text(name) ?? "")
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
    // Accepts "12.5" and "12,5"; NaN marks something that isn't a number.
    number: (name: string) => {
      const value = text(name);
      return value === null ? null : Number(value.replace(",", "."));
    },
  };
}

function checkNumber(
  errors: Record<string, string>,
  name: string,
  value: number | null,
  { min, max, integer }: { min: number; max: number; integer?: boolean },
) {
  if (value === null) return;
  if (
    !Number.isFinite(value) ||
    value < min ||
    value > max ||
    (integer && !Number.isInteger(value))
  ) {
    errors[name] =
      `Escribí un número${integer ? " entero" : ""} entre ${min} y ${max}`;
  }
}

function checkPhoto(errors: Record<string, string>, url: string | null) {
  const allowed = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/photos/`;
  if (url && !url.startsWith(allowed))
    errors.photo_url = "Subí la foto de nuevo";
}

function requireAll(
  errors: Record<string, string>,
  values: Record<string, unknown>,
  names: string[],
) {
  for (const name of names) {
    if (values[name] === null) errors[name] ??= REQUIRED_TO_PUBLISH;
  }
}

async function uniqueSlug(
  supabase: Awaited<ReturnType<typeof requireAdmin>>,
  table: "guides" | "experiences",
  name: string,
) {
  const base =
    name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60)
      .replace(/-$/, "") || "nahtivo";
  const { data } = await supabase
    .from(table)
    .select("slug")
    .like("slug", `${base}%`);
  const taken = new Set(data?.map((row) => row.slug));
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}

export async function saveGuide(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await requireAdmin();
  const { text, lines, number } = reader(formData);
  const id = text("id");
  const status = text("status") === "published" ? "published" : "draft";

  const values = {
    status,
    name: text("name"),
    town_slug: text("town_slug"),
    photo_url: text("photo_url"),
    years_experience: number("years_experience"),
    languages: formData.getAll("languages").map(String),
    bio_es: text("bio_es"),
    bio_en: text("bio_en"),
    specialties_es: lines("specialties_es"),
    specialties_en: lines("specialties_en"),
  };

  const errors: Record<string, string> = {};
  if (!values.name) errors.name = REQUIRED;
  if (!towns.some((t) => t.slug === values.town_slug)) {
    errors.town_slug = REQUIRED;
  }
  checkNumber(errors, "years_experience", values.years_experience, {
    min: 0,
    max: 80,
    integer: true,
  });
  checkPhoto(errors, values.photo_url);
  if (status === "published") {
    requireAll(errors, values, ["photo_url", "bio_es"]);
  }
  if (Object.keys(errors).length > 0) return { errors };

  const { data, error } = id
    ? await supabase.from("guides").update(values).eq("id", id).select("id")
    : await supabase
        .from("guides")
        .insert({
          ...values,
          slug: await uniqueSlug(supabase, "guides", values.name!),
        })
        .select("id");

  if (error || !data?.length) {
    console.error("Saving guide failed", error);
    return { errors: { form: SAVE_FAILED } };
  }

  const guideId = data[0].id as string;
  const { error: contactError } = await supabase
    .from("guide_contacts")
    .upsert({ guide_id: guideId, phone: text("phone"), notes: text("notes") });
  if (contactError) {
    console.error("Saving guide contact failed", contactError);
    redirect(`/admin/guias/${guideId}?guardado=sin-contacto`);
  }

  redirect(`/admin/guias/${guideId}?guardado=${status}`);
}

export async function saveExperience(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await requireAdmin();
  const { text, lines, number } = reader(formData);
  const id = text("id");
  const status = text("status") === "published" ? "published" : "draft";
  const difficulty = text("difficulty") as Difficulty;

  const values = {
    status,
    guide_id: text("guide_id"),
    category_slug: text("category_slug"),
    town_slug: text("town_slug"),
    title_es: text("title_es"),
    title_en: text("title_en"),
    short_description_es: text("short_description_es"),
    short_description_en: text("short_description_en"),
    description_es: text("description_es"),
    description_en: text("description_en"),
    meeting_point_es: text("meeting_point_es"),
    meeting_point_en: text("meeting_point_en"),
    highlights_es: lines("highlights_es"),
    highlights_en: lines("highlights_en"),
    includes_es: lines("includes_es"),
    includes_en: lines("includes_en"),
    photo_url: text("photo_url"),
    price_usd: number("price_usd"),
    duration_hours: number("duration_hours"),
    group_size_max: number("group_size_max"),
    difficulty: difficulties.includes(difficulty) ? difficulty : "easy",
  };

  const errors: Record<string, string> = {};
  if (!values.title_es) errors.title_es = REQUIRED;
  if (!values.guide_id) errors.guide_id = REQUIRED;
  if (!categories.some((c) => c.slug === values.category_slug)) {
    errors.category_slug = REQUIRED;
  }
  if (!towns.some((t) => t.slug === values.town_slug)) {
    errors.town_slug = REQUIRED;
  }
  checkNumber(errors, "price_usd", values.price_usd, { min: 1, max: 5000 });
  checkNumber(errors, "duration_hours", values.duration_hours, {
    min: 0.5,
    max: 240,
  });
  checkNumber(errors, "group_size_max", values.group_size_max, {
    min: 1,
    max: 100,
    integer: true,
  });
  checkPhoto(errors, values.photo_url);
  if (status === "published") {
    requireAll(errors, values, [
      "photo_url",
      "short_description_es",
      "description_es",
      "meeting_point_es",
      "price_usd",
      "duration_hours",
      "group_size_max",
    ]);
  }
  if (Object.keys(errors).length > 0) return { errors };

  const { data, error } = id
    ? await supabase
        .from("experiences")
        .update(values)
        .eq("id", id)
        .select("id")
    : await supabase
        .from("experiences")
        .insert({
          ...values,
          slug: await uniqueSlug(supabase, "experiences", values.title_es!),
        })
        .select("id");

  if (error || !data?.length) {
    console.error("Saving experience failed", error);
    return { errors: { form: SAVE_FAILED } };
  }

  redirect(`/admin/experiencias/${data[0].id}?guardado=${status}`);
}

export async function deleteGuide(formData: FormData) {
  const supabase = await requireAdmin();
  const id = String(formData.get("id"));
  // The database refuses this while the guide still has experiences.
  const { error } = await supabase.from("guides").delete().eq("id", id);
  redirect(
    error ? `/admin/guias/${id}?error=tiene-experiencias` : "/admin/guias",
  );
}

export async function deleteExperience(formData: FormData) {
  const supabase = await requireAdmin();
  const id = String(formData.get("id"));
  const { data: experience } = await supabase
    .from("experiences")
    .select("slug")
    .eq("id", id)
    .maybeSingle<{ slug: string }>();
  if (!experience) redirect("/admin/experiencias");

  // Customers still need to see what they booked, so keep it if anyone has.
  const { count, error } = await supabase
    .from("reservations")
    .select("id", { count: "exact", head: true })
    .eq("experience_slug", experience.slug);
  if (error || count) {
    redirect(`/admin/experiencias/${id}?error=tiene-reservas`);
  }

  const { error: deleteError } = await supabase
    .from("experiences")
    .delete()
    .eq("id", id);
  redirect(
    deleteError
      ? `/admin/experiencias/${id}?error=no-borrada`
      : "/admin/experiencias",
  );
}
