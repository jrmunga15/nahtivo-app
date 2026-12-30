import { bookingText } from "@/lib/bookings";
import { startsAt } from "@/lib/dates";
import { canTravelerCancel, getBookingByKey } from "@/lib/private-booking";

const escape = (text: string) =>
  text.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
const stamp = (date: Date) =>
  date.toISOString().replace(/[-:]|\.\d{3}/g, "");

// The private link stays out of the event, because calendars get shared.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const locale = searchParams.get("idioma") === "en" ? "en" : "es";
  const booking = await getBookingByKey(searchParams.get("clave"));
  if (!booking?.start_time || !canTravelerCancel(booking)) {
    return new Response("Not found", { status: 404 });
  }

  const { title, meetingPoint, guide } = bookingText(booking, locale);
  const start = startsAt(booking.reservation_date, booking.start_time);
  const hours = Number(booking.departure?.experience.duration_hours) || 2;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Nahtivo//Reservas//ES",
    "BEGIN:VEVENT",
    `UID:${booking.id}@nahtivo.com`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(new Date(start.getTime() + hours * 3_600_000))}`,
    `SUMMARY:${escape(title)}`,
    `DESCRIPTION:${escape(`${guide} · Nahtivo ${booking.confirmation_code}`)}`,
    ...(meetingPoint ? [`LOCATION:${escape(meetingPoint)}`] : []),
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return new Response(lines.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="nahtivo-${booking.confirmation_code}.ics"`,
      "Cache-Control": "private, no-store",
    },
  });
}
