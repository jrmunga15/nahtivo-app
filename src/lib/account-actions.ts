"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { sendBookingEmails } from "@/lib/booking-emails";
import { startsAt } from "@/lib/dates";
import { travelerRefundUSD } from "@/lib/policy";
import { getSupabaseAdminClient } from "@/lib/supabase-admin";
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
  if (!reservation?.start_time) return back("no-cancelada");

  const refund = travelerRefundUSD(reservation);
  const started =
    startsAt(reservation.reservation_date, reservation.start_time) <=
    new Date();
  // If the 48 hours ran out while the page was open, show the new rule first
  // instead of cancelling with a refund the traveler didn't agree to.
  if (started || refund !== Number(formData.get("refund"))) {
    return back("no-cancelada");
  }

  // Customers can't update reservations, so the server does it for them.
  const { data: cancelled, error } = await getSupabaseAdminClient()
    .from("reservations")
    .update({
      cancelled_at: new Date().toISOString(),
      cancelled_by: "traveler",
      refund_usd: refund,
    })
    .eq("id", reservation.id)
    .eq("user_id", user.id)
    .eq("payment_status", "paid")
    .is("cancelled_at", null)
    .select("id");
  if (error) console.error("Cancellation failed", error);
  if (!cancelled?.length) return back("no-cancelada");

  after(() => sendBookingEmails(reservation.id, "cancelled"));
  back("cancelada");
}
