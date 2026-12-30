import "server-only";
import { after } from "next/server";
import { sendBookingEmails } from "@/lib/booking-emails";
import { startsAt } from "@/lib/dates";
import { travelerRefundUSD } from "@/lib/policy";
import { getSupabaseAdminClient } from "@/lib/supabase-admin";

// The caller must already know this booking belongs to whoever is asking.
export async function cancelForTraveler(
  reservation: {
    id: string;
    reservation_date: string;
    start_time: string | null;
    total_usd: number;
    free_cancel_until: string | null;
  },
  agreedRefund: number,
) {
  if (!reservation.start_time) return false;

  const refund = travelerRefundUSD(reservation);
  const started =
    startsAt(reservation.reservation_date, reservation.start_time) <=
    new Date();
  // If the 48 hours ran out while the page was open, show the new rule first
  // instead of cancelling with a refund the traveler didn't agree to.
  if (started || refund !== agreedRefund) return false;

  // Customers can't update reservations, so the server does it for them.
  const { data: cancelled, error } = await getSupabaseAdminClient()
    .from("reservations")
    .update({
      cancelled_at: new Date().toISOString(),
      cancelled_by: "traveler",
      refund_usd: refund,
    })
    .eq("id", reservation.id)
    .eq("payment_status", "paid")
    .is("cancelled_at", null)
    .select("id");
  if (error) console.error("Cancellation failed", error);
  if (!cancelled?.length) return false;

  after(() => sendBookingEmails(reservation.id, "cancelled"));
  return true;
}
