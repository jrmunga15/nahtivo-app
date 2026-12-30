import { notFound, redirect } from "next/navigation";
import AppShell from "@/components/AppShell";
import CancelForm from "@/components/booking/CancelForm";
import { bookingText } from "@/lib/bookings";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isValidLocale } from "@/lib/i18n/config";
import { formatWhen, money, travelerRefundUSD } from "@/lib/policy";
import {
  bookingPath,
  canTravelerCancel,
  getBookingByKey,
} from "@/lib/private-booking";

export default async function CancelReservationPage({
  params,
  searchParams,
}: PageProps<"/[locale]/reserva/cancelar">) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const booking = await getBookingByKey((await searchParams).clave);
  if (!booking?.access_key) redirect(`/${locale}/reserva`);
  const backHref = bookingPath(locale, booking.access_key);
  if (!canTravelerCancel(booking)) redirect(backHref);

  const dict = await getDictionary(locale);
  const t = dict.reservation.cancel;
  const refund = travelerRefundUSD(booking);

  return (
    <AppShell locale={locale} dict={dict}>
      <section className="flex-1 bg-crema py-10 md:py-16">
        <div className="mx-auto w-full max-w-[1160px] px-5 text-xl sm:px-8">
          <h1 className="font-display text-[clamp(2.2rem,5vw,3.5rem)] leading-[1.05] text-balance">
            {t.title}
          </h1>
          <p className="mt-4 font-bold">{bookingText(booking, locale).title}</p>
          <p className="first-letter:uppercase">
            {formatWhen(booking.reservation_date, booking.start_time, locale)}
          </p>
          <p className="mt-4 max-w-xl">
            {(refund > 0 ? t.refund : t.noRefund).replace(
              "{amount}",
              money(booking.total_usd),
            )}
          </p>
          <CancelForm
            locale={locale}
            accessKey={booking.access_key}
            refund={refund}
            backHref={backHref}
            t={t}
          />
        </div>
      </section>
    </AppShell>
  );
}
