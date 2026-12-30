"use server";

import { redirect } from "next/navigation";
import { cancelForTraveler } from "@/lib/cancel-booking";
import { createServerSupabaseClient } from "@/lib/supabase-server";

export async function signOutCustomer(formData: FormData) {
  const locale = formData.get("locale");
  const supabase = await createServerSupabaseClient();
  await supabase.auth.signOut();
  redirect(typeof locale === "string" ? `/${locale}` : "/");
}

export async function cancelOwnReservation(formData: FormData) {
  const locale = formData.get("locale") === "en" ? "en" : "es";
  const back = (result: "cancelada" | "no-cancelada"): never =>
    redirect(`/${locale}/cuenta?estado=${result}`);

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/cuenta/ingresar`);

  const { data: reservation } = await supabase
    .from("reservations")
    .select("id, reservation_date, start_time, total_usd, free_cancel_until")
    .eq("id", String(formData.get("id")))
    .eq("user_id", user.id)
    .maybeSingle<{
      id: string;
      reservation_date: string;
      start_time: string | null;
      total_usd: number;
      free_cancel_until: string | null;
    }>();
  if (!reservation) return back("no-cancelada");

  const cancelled = await cancelForTraveler(
    reservation,
    Number(formData.get("refund")),
  );
  back(cancelled ? "cancelada" : "no-cancelada");
}
