import type { Locale } from "@/lib/i18n/config";
import type { PaymentFields } from "@/lib/reservations";
import { formatWhen, guideShareUSD, money } from "@/lib/policy";

// Everything the panel and the emails need to know about one reservation.
export const BOOKING_SELECT =
  "*, departure:departures(experience:experiences(slug, duration_hours, title_es, title_en, meeting_point_es, meeting_point_en, guide:guides(name, contact:guide_contacts(phone))))";

export type Booking = PaymentFields & {
  id: string;
  created_at: string;
  experience_slug: string;
  reservation_date: string;
  start_time: string | null;
  people: number;
  full_name: string;
  email: string;
  phone: string;
  notes: string | null;
  locale: string | null;
  confirmation_code: string;
  access_key: string | null;
  payment_url: string | null;
  total_usd: number;
  commission_usd: number | null;
  free_cancel_until: string | null;
  cancelled_by: "traveler" | "nahtivo" | null;
  refund_usd: number | null;
  refunded_at: string | null;
  guide_paid_at: string | null;
  departure: {
    experience: {
      slug: string;
      duration_hours: number | null;
      title_es: string;
      title_en: string | null;
      meeting_point_es: string | null;
      meeting_point_en: string | null;
      guide: { name: string; contact: { phone: string | null } | null };
    };
  } | null;
};

export const bookingTitle = (b: Booking) =>
  b.departure?.experience.title_es ?? b.experience_slug;

// What the traveler sees, in their language.
export function bookingText(b: Booking, locale: Locale) {
  const experience = b.departure?.experience;
  return {
    title: (locale === "en" && experience?.title_en) || bookingTitle(b),
    meetingPoint:
      (locale === "en" && experience?.meeting_point_en) ||
      experience?.meeting_point_es ||
      null,
    guide: experience?.guide.name ?? "Nahtivo",
  };
}

// Opens WhatsApp with the message already written for the guide.
export function guideWhatsAppUrl(b: Booking) {
  const guide = b.departure?.experience.guide;
  let digits = (guide?.contact?.phone ?? "").replace(/\D/g, "");
  if (digits.length === 8) digits = `503${digits}`;
  if (!guide || digits.length < 10) return null;

  const what = `${bookingTitle(b)}, ${formatWhen(b.reservation_date, b.start_time, "es")}`;
  const who = `${b.full_name}, ${b.people} ${b.people === 1 ? "persona" : "personas"}`;
  const message = b.cancelled_at
    ? `Hola ${guide.name}, se canceló una reserva de Nahtivo.\n${what}\n${who}`
    : [
        `Hola ${guide.name}, tenés una reserva de Nahtivo.`,
        what,
        who,
        `Teléfono: ${b.phone}`,
        b.notes && `Notas: ${b.notes}`,
        `Te tocan ${money(guideShareUSD(b))}.`,
        "¿Me confirmás que la recibiste?",
      ]
        .filter(Boolean)
        .join("\n");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
