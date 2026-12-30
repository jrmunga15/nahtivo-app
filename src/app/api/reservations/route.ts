import { NextResponse } from "next/server";
import { getExperience, isPublic } from "@/lib/catalog";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { totalUSD as getTotalUSD } from "@/lib/money";
import { createPaymentLink } from "@/lib/wompi";

type ReservationErrors = Partial<
  Record<"date" | "people" | "fullName" | "phone", string>
>;

const phonePattern = /^[0-9+()\s-]{7,}$/;

function isFutureDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return false;

  const tomorrow = new Date();
  tomorrow.setHours(0, 0, 0, 0);
  tomorrow.setDate(tomorrow.getDate() + 1);

  return date.getTime() >= tomorrow.getTime();
}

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

  const { experienceSlug, locale, date, people, fullName, phone, notes } =
    body as Record<string, unknown>;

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

  if (typeof date !== "string" || !isFutureDate(date)) {
    errors.date = "invalidDate";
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

  let paymentLink;
  try {
    paymentLink = await createPaymentLink({
      reference: confirmationCode,
      amountUSD: totalUSD,
      productName: experience.title[reservationLocale],
      description: `${peopleCount} × ${experience.title[reservationLocale]} — ${date}`,
      redirectUrl: `${origin}/${reservationLocale}/cuenta?reserva=${confirmationCode}`,
      webhookUrl: `${origin}/api/wompi/webhook`,
      notifyEmails: process.env.WOMPI_NOTIFY_EMAILS,
    });
  } catch (error) {
    console.error("Wompi payment link failed", error);
    return NextResponse.json(
      { ok: false, errors: {}, error: "payment_unavailable" },
      { status: 502 },
    );
  }

  const { error: insertError } = await supabase.from("reservations").insert({
    experience_slug: experience.slug,
    locale: reservationLocale,
    reservation_date: date,
    people: peopleCount,
    full_name: fullName,
    email: user.email,
    phone,
    notes: typeof notes === "string" && notes.length > 0 ? notes : null,
    confirmation_code: confirmationCode,
    total_usd: totalUSD,
    user_id: user.id,
    payment_status: "pending",
    payment_url: paymentLink.url,
    wompi_link_id: paymentLink.linkId,
  });

  if (insertError) {
    return NextResponse.json(
      { ok: false, errors: {}, error: "insert_failed" },
      { status: 500 },
    );
  }

  return NextResponse.json({
    ok: true,
    confirmationCode,
    totalUSD,
    paymentUrl: paymentLink.url,
  });
}
