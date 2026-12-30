import { NextResponse } from "next/server";
import { getExperience, isPublic } from "@/lib/catalog";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { totalUSD as getTotalUSD } from "@/lib/money";
import { getSupabaseAdminClient } from "@/lib/supabase-admin";
import { commissionUSD, formatWhen, freeCancelUntil } from "@/lib/policy";
import { createPaymentLink } from "@/lib/wompi";

type ReservationErrors = Partial<
  Record<"date" | "people" | "fullName" | "phone", string>
>;

const uuidPattern = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const phonePattern = /^[0-9+()\s-]{7,}$/;

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { ok: false, errors: {}, error: "unauthenticated" },
      { status: 401 },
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
  if (typeof phone !== "string" || !phonePattern.test(phone)) {
    errors.phone = "invalidPhone";
  }

  if (Object.keys(errors).length > 0) {
    return NextResponse.json({ ok: false, errors }, { status: 400 });
  }

  const confirmationCode = `NAHT-${Math.random()
    .toString(36)
    .slice(2, 8)
    .toUpperCase()}`;
  const totalUSD = getTotalUSD(experience.priceUSD, peopleCount);
  const reservationLocale = locale === "en" ? "en" : "es";
  const origin = new URL(request.url).origin;

  // Creating reservations is reserved for the server (see book_departure in
  // schema.sql), and getUser() above already proved who is asking.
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

  // Hold the places first, so nobody reaches the payment page for a date that
  // just filled up.
  const { data: hold, error: holdError } = await admin
    .rpc("book_departure", {
      p_departure_id: departureId,
      p_experience_id: experience.id,
      p_user_id: user.id,
      p_people: peopleCount,
      p_full_name: fullName,
      p_email: user.email,
      p_phone: phone,
      p_notes: typeof notes === "string" && notes.length > 0 ? notes : null,
      p_locale: reservationLocale,
      p_confirmation_code: confirmationCode,
      p_total_usd: totalUSD,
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
      redirectUrl: `${origin}/${reservationLocale}/cuenta?reserva=${confirmationCode}`,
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
