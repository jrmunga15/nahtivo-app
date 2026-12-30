import { randomInt } from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/account";
import { getExperience, isPublic } from "@/lib/catalog";
import { totalUSD as getTotalUSD } from "@/lib/money";
import { getSupabaseAdminClient } from "@/lib/supabase-admin";
import { commissionUSD, formatWhen, freeCancelUntil } from "@/lib/policy";
import { cleanEmail, emailError, isPhone } from "@/lib/contact";
import { bookingPath, newAccessKey } from "@/lib/private-booking";
import { isWaitlistMode } from "@/lib/siteMode";
import { allowAttempt, visitorFingerprint } from "@/lib/visitor";
import { createPaymentLink } from "@/lib/wompi";

type ReservationErrors = Partial<
  Record<"date" | "people" | "fullName" | "email" | "phone", string>
>;

const uuidPattern = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

// Without 0, O, 1, I and L, which are easy to confuse when read out loud.
const codeLetters = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const newConfirmationCode = () =>
  `NAHT-${Array.from({ length: 6 }, () => codeLetters[randomInt(codeLetters.length)]).join("")}`;

export async function POST(request: Request) {
  // An account is optional: without one, the private link in the email is how
  // the traveler gets back to the booking.
  const { user, profile } = await getCurrentUser();

  if (isWaitlistMode() && !profile?.is_admin) {
    return NextResponse.json(
      { ok: false, errors: {}, error: "closed" },
      { status: 403 },
    );
  }

  const body = await request.json().catch(() => null);

  if (!body || typeof body !== "object") {
    return NextResponse.json({ ok: false, errors: {} }, { status: 400 });
  }

  const {
    experienceSlug,
    locale,
    departureId,
    people,
    fullName,
    phone,
    notes,
  } = body as Record<string, unknown>;

  const experience =
    typeof experienceSlug === "string"
      ? await getExperience(experienceSlug)
      : undefined;

  if (!experience || !isPublic(experience)) {
    return NextResponse.json(
      { ok: false, errors: {}, error: "unknown_experience" },
      { status: 404 },
    );
  }

  const errors: ReservationErrors = {};
  const email = cleanEmail(user ? user.email : body.email);
  const invalidEmail = emailError(email);
  if (invalidEmail) errors.email = invalidEmail;
  const peopleCount = Number(people);

  if (typeof departureId !== "string" || !uuidPattern.test(departureId)) {
    errors.date = "chooseDate";
  }
  if (!Number.isInteger(peopleCount) || peopleCount < 1) {
    errors.people = "minPeople";
  } else if (peopleCount > experience.groupSizeMax) {
    errors.people = "maxPeople";
  }
  if (typeof fullName !== "string" || fullName.trim().length === 0) {
    errors.fullName = "required";
  }
  if (!isPhone(phone)) {
    errors.phone = "invalidPhone";
  }

  if (Object.keys(errors).length > 0) {
    return NextResponse.json({ ok: false, errors }, { status: 400 });
  }

  const confirmationCode = newConfirmationCode();
  const accessKey = newAccessKey();
  const totalUSD = getTotalUSD(experience.priceUSD, peopleCount);
  const reservationLocale = locale === "en" ? "en" : "es";
  const origin = new URL(request.url).origin;

  // Creating reservations is reserved for the server (see book_departure in
  // schema.sql).
  let admin;
  try {
    admin = getSupabaseAdminClient();
  } catch (error) {
    console.error("Booking is not configured", error);
    return NextResponse.json(
      { ok: false, errors: {}, error: "payment_unavailable" },
      { status: 502 },
    );
  }

  // Holding places is free, so without an account someone could block a date
  // by starting bookings over and over.
  if (!user) {
    const visitor = await visitorFingerprint();
    const allowed =
      (await allowAttempt("book-date", `${visitor}:${departureId}`, 6, 1440)) &&
      (await allowAttempt("book", visitor, 20, 1440));
    if (!allowed) {
      return NextResponse.json(
        { ok: false, errors: {}, error: "too_many_attempts" },
        { status: 429 },
      );
    }
  }

  // Hold the places first, so nobody reaches the payment page for a date that
  // just filled up.
  const { data: hold, error: holdError } = await admin
    .rpc("book_departure", {
      p_departure_id: departureId,
      p_experience_id: experience.id,
      p_user_id: user?.id ?? null,
      p_people: peopleCount,
      p_full_name: String(fullName).trim().slice(0, 120),
      p_email: email,
      p_phone: String(phone).trim(),
      p_notes: (typeof notes === "string" && notes.trim().slice(0, 1000)) || null,
      p_locale: reservationLocale,
      p_confirmation_code: confirmationCode,
      p_total_usd: totalUSD,
      p_access_key: accessKey,
    })
    .single<{ reservation_id: string; hold_expires_at: string }>();

  if (holdError) {
    const reason = ["not_enough_spots", "departure_unavailable"].find(
      (code) => code === holdError.message,
    );
    if (!reason) console.error("Booking failed", holdError);
    return NextResponse.json(
      { ok: false, errors: {}, error: reason ?? "insert_failed" },
      { status: reason ? 409 : 500 },
    );
  }

  // Asked for only once: the account keeps it for the next booking.
  if (user && !profile?.phone) {
    const { error } = await admin
      .from("profiles")
      .update({ phone: String(phone).trim() })
      .eq("id", user.id);
    if (error) console.error("Could not save the phone", error);
  }

  try {
    const { data: departure } = await admin
      .from("departures")
      .select("starts_on, start_time")
      .eq("id", departureId)
      .single<{ starts_on: string; start_time: string }>()
      .throwOnError();
    const when = formatWhen(
      departure.starts_on,
      departure.start_time,
      reservationLocale,
    );

    const paymentLink = await createPaymentLink({
      reference: confirmationCode,
      amountUSD: totalUSD,
      productName: experience.title[reservationLocale],
      description: `${peopleCount} × ${experience.title[reservationLocale]} — ${when}`,
      redirectUrl: `${origin}${bookingPath(reservationLocale, accessKey)}`,
      webhookUrl: `${origin}/api/wompi/webhook`,
      notifyEmails: process.env.WOMPI_NOTIFY_EMAILS,
      expiresAt: new Date(hold.hold_expires_at),
    });

    await admin
      .from("reservations")
      .update({
        payment_url: paymentLink.url,
        wompi_link_id: paymentLink.linkId,
        commission_usd: commissionUSD(totalUSD),
        free_cancel_until: freeCancelUntil(
          departure.starts_on,
          departure.start_time,
        ).toISOString(),
      })
      .eq("id", hold.reservation_id)
      .throwOnError();

    return NextResponse.json({
      ok: true,
      confirmationCode,
      totalUSD,
      paymentUrl: paymentLink.url,
    });
  } catch (error) {
    console.error("Wompi payment link failed", error);
    // Nobody can pay for it, so give the places back right away.
    await admin.from("reservations").delete().eq("id", hold.reservation_id);
    return NextResponse.json(
      { ok: false, errors: {}, error: "payment_unavailable" },
      { status: 502 },
    );
  }
}
