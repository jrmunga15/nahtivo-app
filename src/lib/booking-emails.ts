import "server-only";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import {
  BOOKING_SELECT,
  bookingText,
  bookingTitle,
  guideWhatsAppUrl,
  type Booking,
} from "@/lib/bookings";
import { notifyEmails, renderEmail, sendEmail } from "@/lib/email";
import {
  cancelRuleText,
  formatWhen,
  guideShareUSD,
  money,
} from "@/lib/policy";
import { formatDay, todayInElSalvador } from "@/lib/dates";
import { bookingPath } from "@/lib/private-booking";
import { whatsAppUrl } from "@/lib/social";
import { getSupabaseAdminClient } from "@/lib/supabase-admin";

export type BookingEvent = "paid" | "cancelled" | "refunded";

const SITE_URL = "https://www.nahtivo.com";

const bookingUrl = (b: Booking, locale: Locale) =>
  SITE_URL +
  (b.access_key ? bookingPath(locale, b.access_key) : `/${locale}/cuenta`);

// Call it inside after(): it runs once the response is out, and only logs if
// something goes wrong.
export async function sendBookingEmails(id: string, event: BookingEvent) {
  try {
    const { data: booking } = await getSupabaseAdminClient()
      .from("reservations")
      .select(BOOKING_SELECT)
      .eq("id", id)
      .single<Booking>()
      .throwOnError();
    await Promise.all([
      sendToTraveler(booking, event),
      event !== "refunded" && sendToTeam(booking, event),
    ]);
  } catch (error) {
    console.error(`Booking emails failed (${event}, ${id})`, error);
  }
}

async function sendToTraveler(b: Booking, event: BookingEvent) {
  const locale: Locale = b.locale === "en" ? "en" : "es";
  const dict = await getDictionary(locale);
  const t = dict.emails;
  const { title, meetingPoint, guide } = bookingText(b, locale);
  const refund = Number(b.refund_usd ?? 0);

  const fill = (text: string) =>
    text
      .replace("{name}", b.full_name.trim().split(/\s+/)[0])
      .replace("{guide}", guide)
      .replace("{experience}", title)
      .replace("{amount}", money(refund));

  const copy = {
    paid: { ...t.paid, outro: undefined },
    cancelled: {
      ...t.cancelled,
      intro:
        b.cancelled_by === "nahtivo" ? t.cancelled.introNahtivo : t.cancelled.intro,
      outro: refund > 0 ? t.cancelled.refund : t.cancelled.noRefund,
    },
    refunded: { ...t.refunded, outro: undefined },
  }[event];

  const rows: [string, string][] = [
    [t.rows.experience, title],
    [t.rows.when, formatWhen(b.reservation_date, b.start_time, locale)],
  ];
  if (event === "paid") {
    rows.push([t.rows.guide, guide]);
    if (meetingPoint) rows.push([t.rows.meetingPoint, meetingPoint]);
    rows.push([t.rows.people, String(b.people)]);
    rows.push([t.rows.total, money(b.total_usd)]);
  }
  rows.push([t.rows.code, b.confirmation_code]);
  if (event === "paid" && b.free_cancel_until) {
    rows.push([
      t.rows.cancel,
      cancelRuleText(new Date(b.free_cancel_until), locale, dict),
    ]);
  }

  return sendEmail({
    to: [b.email],
    key: `booking-${event}/${b.id}`,
    subject: fill(copy.subject),
    ...renderEmail({
      title: fill(copy.title),
      intro: fill(copy.intro),
      rows,
      outro: copy.outro && fill(copy.outro),
      buttons: [
        { label: t.account, href: bookingUrl(b, locale) },
        { label: t.help, href: whatsAppUrl },
      ],
    }),
  });
}

// For someone who lost their link. Also for use inside after().
export async function sendBookingLinks(email: string, locale: Locale) {
  try {
    const { data } = await getSupabaseAdminClient()
      .from("reservations")
      .select(BOOKING_SELECT)
      .eq("email", email)
      .eq("payment_status", "paid")
      .not("access_key", "is", null)
      .gte("reservation_date", todayInElSalvador())
      .order("reservation_date")
      .limit(10)
      .returns<Booking[]>()
      .throwOnError();
    if (!data?.length) return;

    const { emails } = await getDictionary(locale);
    const t = emails.links;
    await sendEmail({
      to: [email],
      key: `links/${data[0].id}/${Date.now()}`,
      subject: t.subject,
      ...renderEmail({
        title: t.title,
        intro: t.intro,
        rows: data.map((b) => [
          formatWhen(b.reservation_date, b.start_time, locale),
          bookingText(b, locale).title,
        ]),
        buttons: [
          ...data.map((b) => ({
            label:
              data.length === 1
                ? emails.account
                : `${bookingText(b, locale).title}, ${formatDay(b.reservation_date, locale)}`,
            href: bookingUrl(b, locale),
          })),
          { label: emails.help, href: whatsAppUrl },
        ],
      }),
    });
  } catch (error) {
    console.error("Booking links email failed", error);
  }
}

// To Jose, always in Spanish.
async function sendToTeam(b: Booking, event: "paid" | "cancelled") {
  const refund = Number(b.refund_usd ?? 0);
  const test = b.payment_is_real === false ? "[PRUEBA] " : "";
  const paid = event === "paid";
  const whatsApp = guideWhatsAppUrl(b);

  return sendEmail({
    to: notifyEmails(),
    key: `team-${event}/${b.id}`,
    subject: `${test}${paid ? "Reserva nueva" : "Reserva cancelada"}: ${bookingTitle(b)}, ${formatWhen(b.reservation_date, b.start_time, "es")}`,
    ...renderEmail({
      title: paid ? "Reserva nueva" : "Reserva cancelada",
      intro: paid
        ? "Ya está pagada. Falta avisarle al guía."
        : refund > 0
          ? `Hay que devolver ${money(refund)} desde el panel de Wompi. Después marcala como devuelta en el panel de Nahtivo.`
          : "Canceló tarde: no hay devolución y al guía le toca su parte.",
      rows: [
        ["Experiencia", bookingTitle(b)],
        ["Fecha", formatWhen(b.reservation_date, b.start_time, "es")],
        ["Guía", b.departure?.experience.guide.name ?? "—"],
        ["Viajero", `${b.full_name} (${b.people})`],
        ["Contacto", `${b.phone}\n${b.email}`],
        ["Notas", b.notes || "—"],
        ["Total", money(b.total_usd)],
        ["Para Nahtivo", money(refund > 0 ? 0 : (b.commission_usd ?? 0))],
        ["Para el guía", money(guideShareUSD(b))],
        ["Código", b.confirmation_code],
      ],
      outro: whatsApp
        ? undefined
        : "El guía no tiene teléfono guardado. Agregalo en su ficha para avisarle con un toque.",
      buttons: [
        ...(whatsApp
          ? [{ label: "Avisarle al guía por WhatsApp", href: whatsApp }]
          : []),
        { label: "Abrir el panel", href: `${SITE_URL}/admin` },
      ],
    }),
  });
}
