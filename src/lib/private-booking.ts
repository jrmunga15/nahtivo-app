import "server-only";
import { randomBytes } from "node:crypto";
import type { User } from "@supabase/supabase-js";
import type { Locale } from "@/lib/i18n/config";
import { BOOKING_SELECT, type Booking } from "@/lib/bookings";
import { startsAt } from "@/lib/dates";
import { paymentState } from "@/lib/reservations";
import { getSupabaseAdminClient } from "@/lib/supabase-admin";

// Every booking has a private page, opened with a key instead of an account.
// Whoever has the key can see the booking, so it never goes in logs, in
// analytics or in anything another person receives.
export const newAccessKey = () => randomBytes(32).toString("base64url");

export const bookingPath = (locale: Locale, key: string) =>
  `/${locale}/reserva?clave=${key}`;

// Reads only the key, because Wompi adds its own values to the address.
export const readAccessKey = (value: unknown) =>
  typeof value === "string"
    ? value.match(/^[\w-]{43}(?![\w-])/)?.[0]
    : undefined;

export async function getBookingByKey(value: unknown) {
  const key = readAccessKey(value);
  if (!key) return null;
  const { data } = await getSupabaseAdminClient()
    .from("reservations")
    .select(BOOKING_SELECT)
    .eq("access_key", key)
    .maybeSingle<Booking>()
    .throwOnError();
  return data;
}

// Only after checking that this person is signed in: it skips the database's
// own rules, so an outing taken off the site still shows who leads it.
export async function getBookingsOf(userId: string) {
  const { data } = await getSupabaseAdminClient()
    .from("reservations")
    .select(BOOKING_SELECT)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .returns<Booking[]>()
    .throwOnError();
  return data ?? [];
}

export const hasStarted = (b: Booking) =>
  b.start_time !== null &&
  startsAt(b.reservation_date, b.start_time) <= new Date();

export const canTravelerCancel = (b: Booking) =>
  ["paid", "test"].includes(paymentState(b)) &&
  b.start_time !== null &&
  !hasStarted(b);

// Bookings made without an account join it once its email is proven. Supabase
// can also accept emails without checking them, and then nothing was sent, so
// both dates are needed: otherwise anyone could claim someone else's bookings.
export async function claimGuestBookings(user: User) {
  if (!user.email || !user.email_confirmed_at || !user.confirmation_sent_at) {
    return;
  }
  const { error } = await getSupabaseAdminClient()
    .from("reservations")
    .update({ user_id: user.id })
    .eq("email", user.email.toLowerCase())
    .is("user_id", null);
  if (error) console.error("Could not claim guest bookings", error);
}
