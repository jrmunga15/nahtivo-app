export type PaymentFields = {
  payment_status: "pending" | "paid";
  payment_is_real?: boolean | null;
  expires_at: string | null;
  cancelled_at: string | null;
};

// An unpaid reservation holds its places only until expires_at. Nothing has to
// clean it up afterwards: everyone who counts places compares the time.
export function paymentState(reservation: PaymentFields) {
  if (reservation.cancelled_at) return "cancelled";
  if (reservation.payment_status === "paid") {
    return reservation.payment_is_real === false ? "test" : "paid";
  }
  return reservation.expires_at && new Date(reservation.expires_at) > new Date()
    ? "pending"
    : "expired";
}

export const holdsPlaces = (reservation: PaymentFields) =>
  !["cancelled", "expired"].includes(paymentState(reservation));

export const paymentLabels: Record<ReturnType<typeof paymentState>, string> = {
  paid: "Pagada",
  test: "Pagada (prueba)",
  pending: "Pagando ahora",
  expired: "Venció sin pagar",
  cancelled: "Cancelada",
};
