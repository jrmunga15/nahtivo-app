import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { isValidLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getCurrentUser } from "@/lib/account";
import AppShell from "@/components/AppShell";
import ProfileForm from "@/components/account/ProfileForm";
import { startsAt } from "@/lib/dates";
import { formatWhen, money, travelerRefundUSD } from "@/lib/policy";
import { paymentState, type PaymentFields } from "@/lib/reservations";
import { cancelOwnReservation, signOutCustomer } from "@/lib/account-actions";

type Reservation = PaymentFields & {
  id: string;
  experience_slug: string;
  reservation_date: string;
  people: number;
  confirmation_code: string;
  total_usd: number;
  created_at: string;
  start_time: string | null;
  payment_url: string | null;
  free_cancel_until: string | null;
  refund_usd: number | null;
  refunded_at: string | null;
};

const canCancel = (r: Reservation) =>
  ["paid", "test"].includes(paymentState(r)) &&
  r.start_time !== null &&
  startsAt(r.reservation_date, r.start_time) > new Date();

export default async function AccountPage({
  params,
  searchParams,
}: PageProps<"/[locale]/cuenta">) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const search = await searchParams;
  const returnedCode =
    typeof search.reserva === "string" ? search.reserva : undefined;

  const { supabase, user, profile } = await getCurrentUser();
  if (!user) redirect(`/${locale}/cuenta/ingresar`);

  const dict = await getDictionary(locale);
  const t = dict.account.dashboard;

  const { data: reservations, error } = await supabase
    .from("reservations")
    .select(
      "id, experience_slug, reservation_date, people, confirmation_code, total_usd, created_at, payment_status, payment_url, payment_is_real, start_time, expires_at, free_cancel_until, cancelled_at, refund_usd, refunded_at",
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .returns<Reservation[]>();
  if (error) throw new Error(`Could not load reservations: ${error.message}`);

  const { data: titles } = await supabase
    .from("experiences")
    .select("slug, title_es, title_en")
    .in("slug", reservations?.map((r) => r.experience_slug) ?? [])
    .returns<{ slug: string; title_es: string; title_en: string | null }[]>();

  const returnedReservation = returnedCode
    ? reservations?.find((r) => r.confirmation_code === returnedCode)
    : undefined;

  return (
    <AppShell locale={locale} dict={dict}>
      <div className="mx-auto w-full max-w-3xl px-6 py-10">
        <div className="flex items-center justify-between">
          <h1 className="font-heading text-2xl font-extrabold text-bosque">
            {t.title}
          </h1>
          <form action={signOutCustomer}>
            <input type="hidden" name="locale" value={locale} />
            <button
              type="submit"
              className="rounded-full border border-bosque/20 px-4 py-2 text-sm font-semibold text-bosque hover:bg-bosque/5"
            >
              {t.logOut}
            </button>
          </form>
        </div>

        {returnedReservation && (
          <div
            className={`mt-6 rounded-2xl border-2 p-5 ${
              returnedReservation.payment_status === "paid"
                ? "border-acento bg-acento/10"
                : "border-sol bg-sol/10"
            }`}
          >
            <p className="font-heading text-lg font-bold text-bosque">
              {returnedReservation.payment_status === "paid"
                ? t.returnPaidTitle
                : t.returnPendingTitle}
            </p>
            <p className="mt-1 text-sm text-bosque/70">
              {returnedReservation.payment_status === "paid"
                ? t.returnPaidBody
                : t.returnPendingBody}
            </p>
          </div>
        )}

        {search.estado === "cancelada" && (
          <p
            role="status"
            className="mt-6 rounded-xl bg-verde/10 px-4 py-3 font-semibold text-verde"
          >
            {t.cancelDone}
          </p>
        )}
        {search.estado === "no-cancelada" && (
          <p
            role="alert"
            className="mt-6 rounded-xl bg-red-50 px-4 py-3 font-semibold text-red-700"
          >
            {t.cancelFailed}
          </p>
        )}

        <section className="mt-8">
          <h2 className="mb-3 font-heading text-lg font-bold text-bosque">
            {t.profileTitle}
          </h2>
          <ProfileForm
            dict={dict}
            email={user.email ?? ""}
            initialFullName={profile?.full_name ?? ""}
            initialPhone={profile?.phone ?? ""}
          />
        </section>

        <section className="mt-10">
          <h2 className="mb-3 font-heading text-lg font-bold text-bosque">
            {t.reservationsTitle}
          </h2>

          {reservations && reservations.length > 0 ? (
            <div className="space-y-3">
              {reservations.map((r) => {
                const experience = titles?.find(
                  (e) => e.slug === r.experience_slug,
                );
                const state = paymentState(r);
                return (
                  <div
                    key={r.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-bosque/10 bg-white p-4"
                  >
                    <div>
                      <p className="font-semibold text-bosque">
                        {(locale === "en" && experience?.title_en) ||
                          experience?.title_es ||
                          r.experience_slug}
                      </p>
                      <p className="text-sm text-bosque/60">
                        <span className="inline-block first-letter:uppercase">
                          {formatWhen(r.reservation_date, r.start_time, locale)}
                        </span>{" "}
                        · {r.people}{" "}
                        {r.people === 1
                          ? dict.experience.personUnit
                          : dict.experience.people}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-verde">
                        {r.confirmation_code}
                      </p>
                      <p className="text-sm text-bosque/60">
                        {money(r.total_usd)}
                      </p>
                      <p
                        className={`mt-1 text-xs font-bold ${
                          state === "pending"
                            ? "text-tronco"
                            : state === "expired" || state === "cancelled"
                              ? "text-bosque/60"
                              : "text-verde"
                        }`}
                      >
                        {state === "pending"
                          ? t.statusPending
                          : state === "expired"
                            ? t.statusExpired
                            : state === "cancelled"
                              ? t.statusCancelled
                              : t.statusPaid}
                      </p>
                      {state === "cancelled" && (
                        <p className="text-sm text-bosque">
                          {(Number(r.refund_usd) === 0
                            ? t.refundNone
                            : r.refunded_at
                              ? t.refundDone
                              : t.refundPending
                          ).replace("{amount}", money(r.refund_usd ?? 0))}
                        </p>
                      )}
                      {state === "pending" && r.payment_url && (
                        <a
                          href={r.payment_url}
                          className="mt-2 inline-block rounded-full bg-acento px-4 py-1.5 text-xs font-semibold text-bosque hover:opacity-90"
                        >
                          {t.payNow}
                        </a>
                      )}
                    </div>
                    {canCancel(r) && (
                      <details className="w-full border-t border-bosque/10 pt-3">
                        <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold text-bosque underline underline-offset-4">
                          {t.cancelOpen}
                        </summary>
                        <form action={cancelOwnReservation} className="pb-1">
                          <input type="hidden" name="id" value={r.id} />
                          <input type="hidden" name="locale" value={locale} />
                          <input
                            type="hidden"
                            name="refund"
                            value={travelerRefundUSD(r)}
                          />
                          <p className="text-bosque">
                            {(travelerRefundUSD(r) > 0
                              ? t.cancelFree
                              : t.cancelLate
                            ).replace("{amount}", money(r.total_usd))}
                          </p>
                          <button className="mt-3 min-h-11 rounded-full bg-red-700 px-5 text-sm font-semibold text-white hover:bg-red-800">
                            {t.cancelConfirm}
                          </button>
                        </form>
                      </details>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-bosque/10 bg-bosque/5 p-8 text-center">
              <p className="text-bosque/60">{t.noReservations}</p>
              <Link
                href={`/${locale}/tours`}
                className="mt-3 inline-block text-sm font-semibold text-rios hover:underline"
              >
                {t.exploreCta} →
              </Link>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
