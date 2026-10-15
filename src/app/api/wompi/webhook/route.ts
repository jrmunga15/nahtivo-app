import { NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase-admin";
import { isValidWebhookSignature, type WompiWebhookPayload } from "@/lib/wompi";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("wompi_hash");

  if (!signature || !isValidWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  let payload: WompiWebhookPayload;
  try {
    payload = JSON.parse(rawBody) as WompiWebhookPayload;
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const reference = payload.EnlacePago?.IdentificadorEnlaceComercio;
  const approved = payload.ResultadoTransaccion === "ExitosaAprobada";

  if (!reference || !approved || !payload.IdTransaccion) {
    // Signed but not an approved payment for one of our links: nothing to do.
    return NextResponse.json({ ok: true, ignored: true });
  }

  const supabase = getSupabaseAdminClient();

  const { data: reservation, error: findError } = await supabase
    .from("reservations")
    .select("id, total_usd, payment_status")
    .eq("confirmation_code", reference)
    .maybeSingle<{ id: string; total_usd: number; payment_status: string }>();

  if (findError) {
    return NextResponse.json({ ok: false }, { status: 500 });
  }

  if (!reservation) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  if (reservation.payment_status === "paid") {
    return NextResponse.json({ ok: true, alreadyPaid: true });
  }

  if (
    typeof payload.Monto !== "number" ||
    Math.abs(payload.Monto - Number(reservation.total_usd)) > 0.001
  ) {
    // Paid amount doesn't match what we charged: leave it pending for review.
    return NextResponse.json({ ok: false, error: "amount_mismatch" });
  }

  const { error: updateError } = await supabase
    .from("reservations")
    .update({
      payment_status: "paid",
      paid_at: new Date().toISOString(),
      wompi_transaction_id: payload.IdTransaccion,
      payment_is_real: payload.EsProductiva === true,
    })
    .eq("id", reservation.id)
    .eq("payment_status", "pending");

  if (updateError) {
    return NextResponse.json({ ok: false }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
