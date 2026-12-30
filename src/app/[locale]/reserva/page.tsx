import Link from "next/link";
import { notFound } from "next/navigation";
import AppShell from "@/components/AppShell";
import AutoRefresh from "@/components/AutoRefresh";
import FindBooking from "@/components/booking/FindBooking";
import Ticket from "@/components/Ticket";
import { getCurrentUser } from "@/lib/account";
import { bookingText, type Booking } from "@/lib/bookings";
import { maskEmail } from "@/lib/contact";
import { formatDay } from "@/lib/dates";
import { isEmailConfigured } from "@/lib/email";
import { getDictionary, type Dictionary } from "@/lib/i18n/dictionaries";
import { isValidLocale, type Locale } from "@/lib/i18n/config";
import { cancelRuleText, formatWhen, money } from "@/lib/policy";
import {
  bookingPath,
  canTravelerCancel,
  getBookingByKey,
  hasStarted,
} from "@/lib/private-booking";
import { paymentState } from "@/lib/reservations";
import { homePath } from "@/lib/siteMode";
import { whatsAppUrl } from "@/lib/social";

const link =
  "inline-flex min-h-11 items-center text-lg font-bold underline underline-offset-4";
const mainButton =
  "flex min-h-14 items-center justify-center rounded-xl bg-bosque px-6 text-center font-display text-xl text-white hover:bg-verde";
const secondButton =
  "flex min-h-14 items-center justify-center rounded-xl border-4 border-bosque bg-white px-6 text-center font-display text-xl hover:bg-crema";
const title =
  "font-display text-[clamp(2.2rem,5vw,3.75rem)] leading-[1.05] text-balance";

export default async function ReservationPage({
  params,
  searchParams,
}: PageProps<"/[locale]/reserva">) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const { clave } = await searchParams;
  const dict = await getDictionary(locale);
  const booking = await getBookingByKey(clave);

  if (!booking?.access_key) {
    return (
      <AppShell locale={locale} dict={dict}>
        <section className="flex-1 bg-crema py-10 md:py-16">
          <div className="mx-auto w-full max-w-[1160px] px-5 sm:px-8">
            <FindBooking
              locale={locale}
              dict={dict}
              badLink={clave !== undefined}
            />
            <div className="mt-6 flex flex-col items-start gap-1">
              <Link href={`/${locale}/cuenta/ingresar`} className={link}>
                {dict.reservation.find.haveAccount}
              </Link>
              <a href={whatsAppUrl} className={link}>
                {dict.reservation.help}
              </a>
            </div>
          </div>
        </section>
      </AppShell>
    );
  }

  const t = dict.reservation;
  const state = paymentState(booking);
  const paid = state === "paid" || state === "test";
  const past = paid && hasStarted(booking);
  const { user } = paid ? await getCurrentUser() : { user: null };
  const helpUrl = `${whatsAppUrl}?text=${encodeURIComponent(t.helpText.replace("{code}", booking.confirmation_code))}`;

  return (
    <AppShell locale={locale} dict={dict}>
      {(state === "pending" || state === "expired") && <AutoRefresh />}
      <section className="flex-1 bg-sol py-10 md:py-16">
        <div className="mx-auto grid w-full max-w-[1160px] gap-8 px-5 sm:px-8 md:grid-cols-[1fr_minmax(0,520px)] md:grid-rows-[auto_1fr] md:gap-x-16">
          <div aria-live="polite" className="text-xl">
            {paid && !past && (
              <Paid booking={booking} locale={locale} dict={dict} />
            )}
            {past && <h1 className={title}>{t.pastTitle}</h1>}
            {state === "pending" && (
              <>
                <h1 className={title}>{t.pendingTitle}</h1>
                <p className="mt-4">{t.pendingBody}</p>
                <p className="mt-4">
                  <strong>{t.dontPay}</strong>{" "}
                  {isEmailConfigured()
                    ? t.dontPayBody.replace("{email}", maskEmail(booking.email))
                    : t.dontPayBodyNoEmail}
                </p>
              </>
            )}
            {state === "expired" && (
              <>
                <h1 className={title}>{t.expiredTitle}</h1>
                <p className="mt-4">{t.expiredBody}</p>
                <p className="mt-4 font-bold">{t.expiredPaid}</p>
              </>
            )}
            {state === "cancelled" && (
              <>
                <h1 className={title}>{t.cancelledTitle}</h1>
                <p className="mt-4">
                  {(Number(booking.refund_usd) === 0
                    ? dict.account.dashboard.refundNone
                    : booking.refunded_at
                      ? dict.account.dashboard.refundDone
                      : dict.account.dashboard.refundPending
                  ).replace("{amount}", money(booking.refund_usd ?? 0))}
                  .
                </p>
              </>
            )}
          </div>

          <div className="md:col-start-2 md:row-span-2 md:row-start-1">
            <BookingTicket booking={booking} locale={locale} dict={dict} />
          </div>

          <div className="max-w-md">
            <div className="grid gap-3">
              {paid && !past && (
                <>
                  <a
                    href={shareUrl(booking, locale, dict)}
                    target="_blank"
                    className={mainButton}
                  >
                    {t.whatsApp}
                  </a>
                  <a
                    href={`/api/reservations/calendar?idioma=${locale}&clave=${booking.access_key}`}
                    className={secondButton}
                  >
                    {t.calendar}
                  </a>
                </>
              )}
              {state === "expired" && booking.departure && (
                <Link
                  href={`/${locale}/experiencias/${booking.departure.experience.slug}#fechas`}
                  className={mainButton}
                >
                  {t.chooseAgain}
                </Link>
              )}
              {(past || state === "cancelled") && (
                <Link href={`${homePath(locale)}#salidas`} className={mainButton}>
                  {t.seeOutings}
                </Link>
              )}
            </div>
            {state === "pending" && booking.payment_url && (
              <p className="text-lg">
                {t.notPaid}{" "}
                <a href={booking.payment_url} className={link}>
                  {t.goPay}
                </a>
              </p>
            )}
            {paid && !past && isEmailConfigured() ? (
              <details className="mt-3 text-lg">
                <summary className={`${link} cursor-pointer`}>
                  {t.noEmail}
                </summary>
                <p className="mt-1">
                  {t.noEmailBody.replace("{email}", maskEmail(booking.email))}
                </p>
                <a href={helpUrl} className={link}>
                  {t.help}
                </a>
              </details>
            ) : (
              <a href={helpUrl} className={`${link} mt-3`}>
                {t.help}
              </a>
            )}
          </div>
        </div>
      </section>

      {paid && !user && (
        <section className="bg-crema py-10 md:py-14">
          <div className="mx-auto w-full max-w-[1160px] px-5 sm:px-8">
            <h2 className="font-display text-2xl">{t.again}</h2>
            <p className="mt-2 max-w-xl text-lg">{t.againBody}</p>
            <Link href={`/${locale}/cuenta/registro`} className={link}>
              {t.createAccount}
            </Link>
          </div>
        </section>
      )}
    </AppShell>
  );
}

type Props = { booking: Booking; locale: Locale; dict: Dictionary };

function Paid({ booking, locale, dict }: Props) {
  const t = dict.reservation;
  const { guide } = bookingText(booking, locale);
  const [before, after] = t.emailSent.split("{email}");
  return (
    <>
      <h1 className={title}>{t.paidTitle}</h1>
      <p className="mt-4">
        {t.waiting
          .replace("{guide}", guide)
          .replace("{day}", formatDay(booking.reservation_date, locale))}
      </p>
      <p className="mt-4">
        {isEmailConfigured() ? (
          <>
            {before}
            <strong>{maskEmail(booking.email)}</strong>
            {after}
          </>
        ) : (
          t.saveLink
        )}
      </p>
    </>
  );
}

function BookingTicket({ booking, locale, dict }: Props) {
  const t = dict.reservation;
  const text = bookingText(booking, locale);
  const paid = booking.payment_status === "paid";
  const row = (label: string, value: string) => (
    <div>
      <dt>{label}</dt>
      <dd className="text-xl font-bold first-letter:uppercase">{value}</dd>
    </div>
  );

  return (
    <Ticket
      on="sol"
      stub={
        <>
          <p>{t.rows.code}</p>
          <p className="font-display text-[28px] leading-tight">
            {booking.confirmation_code}
          </p>
          {canTravelerCancel(booking) && (
            <>
              {booking.free_cancel_until && (
                <p className="mt-3 text-lg">
                  {cancelRuleText(
                    new Date(booking.free_cancel_until),
                    locale,
                    dict,
                  )}
                </p>
              )}
              <Link
                href={bookingPath(locale, booking.access_key!).replace(
                  "/reserva?",
                  "/reserva/cancelar?",
                )}
                className={link}
              >
                {t.cancelLink}
              </Link>
            </>
          )}
        </>
      }
    >
      <dl className="grid gap-4">
        {row(t.rows.experience, text.title)}
        {row(
          t.rows.when,
          formatWhen(booking.reservation_date, booking.start_time, locale),
        )}
        {row(t.rows.guide, text.guide)}
        {text.meetingPoint && row(t.rows.meetingPoint, text.meetingPoint)}
        <div className="flex justify-between gap-4">
          {row(
            t.rows.people,
            booking.people === 1
              ? dict.booking.onePerson
              : dict.booking.peopleCount.replace(
                  "{count}",
                  String(booking.people),
                ),
          )}
          <div className="text-right">
            {row(paid ? t.rows.paid : t.rows.total, money(booking.total_usd))}
          </div>
        </div>
      </dl>
    </Ticket>
  );
}

function shareUrl(booking: Booking, locale: Locale, dict: Dictionary) {
  const text = bookingText(booking, locale);
  const message = [
    `${dict.reservation.shareText}: ${text.title}`,
    formatWhen(booking.reservation_date, booking.start_time, locale),
    text.meetingPoint,
    `https://www.nahtivo.com${bookingPath(locale, booking.access_key!)}`,
  ];
  return `https://wa.me/?text=${encodeURIComponent(message.filter(Boolean).join("\n"))}`;
}
