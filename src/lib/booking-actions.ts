"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { sendBookingLinks } from "@/lib/booking-emails";
import { cancelForTraveler } from "@/lib/cancel-booking";
import { cleanEmail, emailError } from "@/lib/contact";
import { isEmailConfigured } from "@/lib/email";
import { bookingPath, getBookingByKey } from "@/lib/private-booking";
import { allowAttempt, fingerprint, visitorFingerprint } from "@/lib/visitor";

const readLocale = (formData: FormData) =>
  formData.get("locale") === "en" ? "en" : "es";

export type CancelState = {
  email: string;
  error?: "required" | "wrongEmail" | "tooMany" | "changed";
};

export async function cancelPrivateBooking(
  _previous: CancelState,
  formData: FormData,
): Promise<CancelState> {
  const locale = readLocale(formData);
  const email = cleanEmail(formData.get("email"));
  if (!email) return { email, error: "required" };

  const booking = await getBookingByKey(formData.get("clave"));
  if (!booking?.access_key) redirect(`/${locale}/reserva`);

  // The page shows part of the email, so guessing the rest must be slow.
  if (!(await allowAttempt("cancel", booking.id, 5, 60))) {
    return { email, error: "tooMany" };
  }
  if (email !== cleanEmail(booking.email)) {
    return { email, error: "wrongEmail" };
  }
  if (!(await cancelForTraveler(booking, Number(formData.get("refund"))))) {
    return { email, error: "changed" };
  }
  redirect(bookingPath(locale, booking.access_key));
}

export type FindState = {
  email: string;
  sent?: boolean;
  error?: string;
};

// Answers the same whether or not the email has bookings, so nobody can use
// it to find out who travels with Nahtivo.
export async function findBookings(
  _previous: FindState,
  formData: FormData,
): Promise<FindState> {
  const locale = readLocale(formData);
  const email = cleanEmail(formData.get("email"));
  const error = emailError(email);
  if (error) return { email, error };
  if (!isEmailConfigured()) return { email, error: "emailDown" };

  if (!(await allowAttempt("find", await visitorFingerprint(), 10, 60))) {
    return { email, error: "tooMany" };
  }
  // Asking again too soon also looks the same; it just sends nothing.
  if (await allowAttempt("find-email", fingerprint(email), 1, 5)) {
    after(() => sendBookingLinks(email, locale));
  }
  return { email, sent: true };
}
