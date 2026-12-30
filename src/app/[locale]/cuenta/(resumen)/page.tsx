import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import AppShell from "@/components/AppShell";
import AutoRefresh from "@/components/AutoRefresh";
import Ticket from "@/components/Ticket";
import { accountLink } from "@/components/account/styles";
import ProfileCard from "@/components/account/ProfileCard";
import { getCurrentUser } from "@/lib/account";
import { signOutCustomer } from "@/lib/account-actions";
import { bookingText, type Booking } from "@/lib/bookings";
import { formatDay, localTime, todayInElSalvador } from "@/lib/dates";
import { isEmailConfigured } from "@/lib/email";
import { getDictionary, type Dictionary } from "@/lib/i18n/dictionaries";
import { isValidLocale, type Locale } from "@/lib/i18n/config";
import { firstName } from "@/lib/names";
import { formatWhen, money } from "@/lib/policy";
import {
  bookingPath,
  claimGuestBookings,
  getBookingsOf,
  hasStarted,
} from "@/lib/private-booking";
import { paymentState } from "@/lib/reservations";
import { homePath } from "@/lib/siteMode";

const mainButton =
  "flex min-h-14 items-center justify-center rounded-xl px-6 text-center font-display text-xl text-white";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/cuenta">): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  const { nav } = await getDictionary(locale);
  return { title: `${nav.myAccount} | Nahtivo`, robots: { index: false } };
}

export default async function AccountPage({
  params,
  searchParams,
}: PageProps<"/[locale]/cuenta">) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const { estado } = await searchParams;

  const { user, profile } = await getCurrentUser();
  if (!user) redirect(`/${locale}/cuenta/ingresar`);
  await claimGuestBookings(user);
  const bookings = await getBookingsOf(user.id);

  const dict = await getDictionary(locale);
  const t = dict.account.dashboard;

  const pending = bookings.filter((b) => paymentState(b) === "pending");
  const upcoming = bookings
    .filter(
      (b) => ["paid", "test"].includes(paymentState(b)) && !isOver(b),
    )
    .sort((a, b) => when(a).localeCompare(when(b)));
  const tickets = [...pending, ...upcoming];
  const others = bookings
    .filter((b) => !tickets.includes(b))
    .sort((a, b) => when(b).localeCompare(when(a)));

  const name = firstName(profile?.full_name);
  const next = upcoming[0];
  const lead =
    pending.length > 0
      ? t.leadPending
      : next
        ? next.reservation_date === todayInElSalvador()
          ? t.leadToday
          : t.leadNext.replace(
              "{day}",
              formatDay(next.reservation_date, locale),
            )
        : others.length > 0
          ? t.leadNothingNext
          : t.leadEmpty;

  return (
    <AppShell locale={locale} dict={dict}>
      {pending.length > 0 && <AutoRefresh />}
      {estado === "clave" && (
        <Banner
          title={dict.account.reset.doneTitle}
          body={dict.account.reset.doneBody}
        />
      )}
      {estado === "lista" && <Banner title={t.ready} />}

      <section className="bg-sol py-10 md:py-20">
        <div className="mx-auto grid w-full max-w-[1160px] gap-8 px-5 sm:px-8 md:grid-cols-[1fr_400px] lg:grid-cols-[1fr_520px] md:gap-x-16">
          <div>
            <h1 className="font-display text-[clamp(2.2rem,5vw,3.75rem)] leading-[1.05] text-balance wrap-anywhere">
              {name ? t.hello.replace("{name}", name) : t.helloNoName}
            </h1>
            <p className="mt-4 max-w-lg text-xl">{lead}</p>
          </div>
          <div className="grid content-start gap-6">
            {tickets.map((booking) => (
              <BookingTicket
                key={booking.id}
                booking={booking}
                locale={locale}
                dict={dict}
              />
            ))}
            {tickets.length === 0 && (
              <Link
                href={`${homePath(locale)}#salidas`}
                className={`${mainButton} bg-bosque hover:bg-verde`}
              >
                {dict.reservation.seeOutings}
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="flex-1 bg-crema py-14 md:py-20">
        <div className="mx-auto grid w-full max-w-[1160px] gap-12 px-5 sm:px-8 md:grid-cols-2 md:gap-16 lg:grid-cols-[1fr_520px]">
          {others.length > 0 && (
            <div>
              <h2 className="font-display text-[28px] leading-tight text-balance">
                {t.othersTitle}
              </h2>
              <ul className="mt-4">
                {others.map((booking) => (
                  <BookingRow
                    key={booking.id}
                    booking={booking}
                    locale={locale}
                    dict={dict}
                  />
                ))}
              </ul>
            </div>
          )}
          {bookings.length === 0 && (
            <div>
              <h2 className="font-display text-[28px] leading-tight text-balance">
                {t.bookedBefore}
              </h2>
              <p className="mt-3 text-xl wrap-anywhere">
                {t.bookedBeforeBody.split("{email}")[0]}
                <strong>{user.email}</strong>
                {t.bookedBeforeBody.split("{email}")[1]}
              </p>
              <Link href={`/${locale}/reserva`} className={accountLink}>
                {t.findBooking}
              </Link>
            </div>
          )}
          <div>
            <h2 className="mb-4 font-display text-[28px] leading-tight">
              {t.profileTitle}
            </h2>
            <ProfileCard
              dict={dict}
              email={user.email ?? ""}
              fullName={profile?.full_name ?? ""}
              phone={profile?.phone ?? ""}
              passwordHref={
                isEmailConfigured() ? `/${locale}/cuenta/olvide` : undefined
              }
            />
            <form action={signOutCustomer} className="mt-4">
              <input type="hidden" name="locale" value={locale} />
              <button className={accountLink}>{t.logOut}</button>
            </form>
          </div>
        </div>
      </section>
    </AppShell>
  );
}

const when = (b: Booking) => `${b.reservation_date} ${b.start_time ?? ""}`;

// Without a time, it is over once its day has passed.
const isOver = (b: Booking) =>
  b.start_time ? hasStarted(b) : b.reservation_date < todayInElSalvador();

function Banner({ title, body }: { title: string; body?: string }) {
  return (
    <div role="status" className="bg-verde py-6 text-white">
      <div className="mx-auto w-full max-w-[1160px] px-5 sm:px-8">
        <p className="font-display text-2xl text-balance">{title}</p>
        {body && <p className="mt-2 text-lg">{body}</p>}
      </div>
    </div>
  );
}

type Props = { booking: Booking; locale: Locale; dict: Dictionary };

function BookingTicket({ booking, locale, dict }: Props) {
  const t = dict.account.dashboard;
  const { rows, goPay } = dict.reservation;
  const text = bookingText(booking, locale);
  const isPending = paymentState(booking) === "pending";
  const row = (label: string, value: string) => (
    <div>
      <dt>{label}</dt>
      <dd className="text-xl font-bold first-letter:uppercase">{value}</dd>
    </div>
  );

  const until = localTime(new Date(booking.expires_at ?? 0), locale);
  const button = `${mainButton} bg-verde hover:bg-bosque`;
  const stub = isPending ? (
    <>
      <p className="text-xl font-bold">
        {(until.startsWith("1:") ? t.heldUntilOne : t.heldUntil).replace(
          "{time}",
          until,
        )}
      </p>
      {booking.payment_url && (
        <a href={booking.payment_url} className={`${button} mt-4`}>
          {goPay}
        </a>
      )}
      <p className="mt-3.5 text-lg">{t.alreadyPaid}</p>
    </>
  ) : (
    booking.access_key && (
      <>
        <Link
          href={bookingPath(locale, booking.access_key)}
          className={button}
        >
          {t.openBooking}
        </Link>
        <p className="mt-3.5 text-lg">{t.openBookingHint}</p>
      </>
    )
  );

  return (
    <Ticket on="sol" tag={isPending ? t.unpaid : undefined} stub={stub}>
      <dl className="grid gap-3.5">
        {row(rows.experience, text.title)}
        {row(
          rows.when,
          formatWhen(booking.reservation_date, booking.start_time, locale),
        )}
        {row(rows.guide, text.guide)}
        {!isPending &&
          text.meetingPoint &&
          row(rows.meetingPoint, text.meetingPoint)}
        {row(
          rows.people,
          booking.people === 1
            ? dict.booking.onePerson
            : dict.booking.peopleCount.replace(
                "{count}",
                String(booking.people),
              ),
        )}
      </dl>
    </Ticket>
  );
}

function BookingRow({ booking, locale, dict }: Props) {
  const t = dict.account.dashboard;
  const { title } = bookingText(booking, locale);
  const state = paymentState(booking);
  return (
    <li className="flex items-start justify-between gap-x-4 border-t-2 border-bosque/30 py-3.5 text-lg">
      <div>
        {booking.access_key ? (
          <Link
            href={bookingPath(locale, booking.access_key)}
            className="inline-flex min-h-11 items-center text-xl font-bold underline underline-offset-4"
          >
            {title}
          </Link>
        ) : (
          <p className="text-xl font-bold">{title}</p>
        )}
        <p className="first-letter:uppercase">
          {formatDay(booking.reservation_date, locale)}
        </p>
        {state === "cancelled" && (
          <p>
            {(Number(booking.refund_usd) === 0
              ? t.refundNone
              : booking.refunded_at
                ? t.refundDone
                : t.refundPending
            ).replace("{amount}", money(booking.refund_usd ?? 0))}
          </p>
        )}
      </div>
      <p className="flex min-h-11 shrink-0 items-center font-bold">
        {state === "cancelled"
          ? t.statusCancelled
          : state === "expired"
            ? t.statusExpired
            : t.statusPast}
      </p>
    </li>
  );
}
