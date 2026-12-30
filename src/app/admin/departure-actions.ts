"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { todayInElSalvador } from "@/lib/dates";

export type DepartureFormState = { error?: string; saved?: string };

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const timePattern = /^\d{2}:\d{2}$/;

function checkCapacity(capacity: number, max: number | null) {
  const limit = max ?? 100;
  return Number.isInteger(capacity) && capacity >= 1 && capacity <= limit
    ? null
    : `Escribí un número de lugares entre 1 y ${limit}`;
}

export async function addDepartures(
  _: DepartureFormState,
  formData: FormData,
): Promise<DepartureFormState> {
  const supabase = await requireAdmin();
  const experienceId = String(formData.get("experience_id"));
  const days = formData.getAll("days").map(String);
  const time = String(formData.get("start_time"));
  const capacity = Number(formData.get("capacity"));

  const { data: experience } = await supabase
    .from("experiences")
    .select("group_size_max")
    .eq("id", experienceId)
    .maybeSingle<{ group_size_max: number | null }>();
  if (!experience) return { error: "Esa experiencia ya no existe" };

  const today = todayInElSalvador();
  if (days.length === 0) return { error: "Tocá al menos un día" };
  if (
    days.length > 100 ||
    days.some((d) => !datePattern.test(d) || d <= today)
  ) {
    return { error: "Elegí días a partir de mañana" };
  }
  if (!timePattern.test(time)) return { error: "Elegí la hora de salida" };
  const capacityError = checkCapacity(capacity, experience.group_size_max);
  if (capacityError) return { error: capacityError };

  // A day that already has this exact time is left as it was.
  const { data, error } = await supabase
    .from("departures")
    .upsert(
      days.map((day) => ({
        experience_id: experienceId,
        starts_on: day,
        start_time: time,
        capacity,
      })),
      {
        onConflict: "experience_id,starts_on,start_time",
        ignoreDuplicates: true,
      },
    )
    .select("id");
  if (error) {
    console.error("Adding departures failed", error);
    return { error: "No se pudo guardar. Intentá de nuevo." };
  }

  revalidatePath("/admin/experiencias", "layout");
  const added = data.length;
  const skipped = days.length - added;
  return {
    saved: [
      added === 1 ? "Se agregó 1 fecha." : `Se agregaron ${added} fechas.`,
      skipped > 0 && `${skipped} ya existían a esa hora.`,
    ]
      .filter(Boolean)
      .join(" "),
  };
}

export async function updateDeparture(formData: FormData) {
  const supabase = await requireAdmin();
  const id = String(formData.get("id"));
  const page = `/admin/experiencias/${formData.get("experience_id")}/fechas`;
  const intent = formData.get("intent");

  if (intent === "delete") {
    // The database refuses this once someone has booked the date.
    const { error } = await supabase.from("departures").delete().eq("id", id);
    if (error) redirect(`${page}?error=fecha-con-reservas`);
  } else if (intent === "open" || intent === "closed") {
    const { error } = await supabase
      .from("departures")
      .update({ status: intent })
      .eq("id", id);
    if (error) redirect(`${page}?error=no-guardado`);
  } else {
    const { data: departure } = await supabase
      .from("departures")
      .select("experience:experiences(group_size_max)")
      .eq("id", id)
      .maybeSingle<{ experience: { group_size_max: number | null } }>();
    const capacity = Number(formData.get("capacity"));
    if (
      !departure ||
      checkCapacity(capacity, departure.experience.group_size_max)
    ) {
      redirect(`${page}?error=lugares`);
    }
    const { error } = await supabase
      .from("departures")
      .update({ capacity })
      .eq("id", id);
    if (error) redirect(`${page}?error=no-guardado`);
  }

  redirect(page);
}
