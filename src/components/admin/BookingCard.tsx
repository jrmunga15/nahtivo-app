import { deleteReservation, updateBooking } from "@/app/admin/actions";
import DeleteButton from "@/components/admin/DeleteButton";
import { bookingTitle, guideWhatsAppUrl, type Booking } from "@/lib/bookings";
import { formatMoment } from "@/lib/dates";
import { formatWhen, guideShareUSD, money } from "@/lib/policy";
import { paymentLabels, paymentState } from "@/lib/reservations";

const small =
  "inline-flex min-h-9 items-center rounded-full border border-bosque/20 px-3 py-1 text-xs font-semibold text-bosque hover:bg-bosque/5";

export default function BookingCard({ booking: b }: { booking: Booking }) {
  const state = paymentState(b);
  const paid = b.payment_status === "paid";
  const refund = Number(b.refund_usd ?? 0);
  const share = guideShareUSD(b);
  const guide = b.departure?.experience.guide.name;
  const whatsApp = paid ? guideWhatsAppUrl(b) : null;

  return (
    <li className="rounded-xl border border-bosque/10 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-bosque">{bookingTitle(b)}</p>
          <p className="text-sm text-bosque/70 first-letter:uppercase">
            {formatWhen(b.reservation_date, b.start_time, "es")}
            {guide && ` · con ${guide}`}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
            state === "paid"
              ? "bg-verde/10 text-verde"
              : state === "test"
                ? "bg-sol/20 text-tronco"
                : "bg-bosque/10 text-bosque/70"
          }`}
        >
          {paymentLabels[state]}
        </span>
      </div>

      {refund > 0 && !b.refunded_at && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-red-50 px-3 py-2">
          <p className="text-sm font-semibold text-red-700">
            Falta devolver {money(refund)}. Hacelo en el panel de Wompi y
            después marcalo aquí.
          </p>
          <BookingButton
            id={b.id}
            intent="refunded"
            label="Ya lo devolví"
            confirmMessage={`¿Ya devolviste ${money(refund)} en Wompi? Le vamos a avisar al viajero por correo.`}
          />
        </div>
      )}

      <dl className="mt-3 grid gap-x-6 gap-y-2 border-t border-bosque/10 pt-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-bosque/60">Viajero</dt>
          <dd className="text-bosque">
            {b.full_name} ({b.people})
            <a
              href={`tel:${b.phone}`}
              className="block text-rios hover:underline"
            >
              {b.phone}
            </a>
            <span className="break-all">{b.email}</span>
          </dd>
        </div>
        <div>
          <dt className="text-bosque/60">Dinero</dt>
          <dd className="text-bosque">
            Total {money(b.total_usd)}
            {b.commission_usd !== null && (
              <span className="block">
                Nahtivo {money(refund > 0 ? 0 : b.commission_usd)} · Guía{" "}
                {money(share)}
              </span>
            )}
            {b.cancelled_at && (
              <span className="block">
                {refund === 0
                  ? "Canceló tarde, sin devolución"
                  : b.refunded_at
                    ? `Devuelto ${money(refund)}`
                    : `Por devolver ${money(refund)}`}
              </span>
            )}
          </dd>
        </div>
        <div>
          <dt className="text-bosque/60">
            {b.confirmation_code} · {formatMoment(new Date(b.created_at), "es")}
          </dt>
          <dd className="whitespace-pre-line text-bosque">
            {b.notes ?? "Sin notas"}
          </dd>
        </div>
      </dl>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {b.access_key && (
          <a
            href={`/${b.locale === "en" ? "en" : "es"}/reserva?clave=${b.access_key}`}
            target="_blank"
            className={small}
          >
            Ver su página
          </a>
        )}
        {whatsApp && (
          <a href={whatsApp} target="_blank" className={small}>
            Avisar al guía por WhatsApp
          </a>
        )}
        {paid && share > 0 && b.commission_usd !== null && (
          <form action={updateBooking}>
            <input type="hidden" name="id" value={b.id} />
            <button
              name="intent"
              value={b.guide_paid_at ? "guide-unpaid" : "guide-paid"}
              className={small}
            >
              {b.guide_paid_at
                ? `✓ Guía pagado (${money(share)}) · Deshacer`
                : `Marcar ${money(share)} como pagado al guía`}
            </button>
          </form>
        )}
        <div className="ml-auto flex gap-2">
          {paid && !b.cancelled_at && (
            <BookingButton
              id={b.id}
              intent="cancel"
              label="Cancelar y devolver todo"
              confirmMessage={`¿Cancelar la reserva de ${b.full_name}? Le vas a tener que devolver ${money(b.total_usd)} y le avisamos por correo. No se puede deshacer.`}
            />
          )}
          {!(paid && b.payment_is_real) && (
            <form action={deleteReservation}>
              <input type="hidden" name="id" value={b.id} />
              <DeleteButton />
            </form>
          )}
        </div>
      </div>
    </li>
  );
}

function BookingButton({
  id,
  intent,
  label,
  confirmMessage,
}: {
  id: string;
  intent: "cancel" | "refunded";
  label: string;
  confirmMessage: string;
}) {
  return (
    <form action={updateBooking}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="intent" value={intent} />
      <DeleteButton label={label} confirmMessage={confirmMessage} />
    </form>
  );
}
