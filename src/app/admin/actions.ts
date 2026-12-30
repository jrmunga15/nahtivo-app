"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { sendBookingEmails } from "@/lib/booking-emails";
import { notifyEmails, renderEmail, sendEmail } from "@/lib/email";
import { getSupabaseAdminClient } from "@/lib/supabase-admin";
import { createServerSupabaseClient } from "@/lib/supabase-server";

export async function signIn(formData: FormData) {
  const email = formData.get("email");
  const password = formData.get("password");

  if (typeof email !== "string" || typeof password !== "string") {
    redirect("/admin/login?error=1");
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    redirect("/admin/login?error=1");
  }

  redirect("/admin");
}

export async function signOut() {
  const supabase = await createServerSupabaseClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

export async function deleteReservation(formData: FormData) {
  const id = formData.get("id");
  if (typeof id !== "string") return;

  const supabase = await requireAdmin();
  await supabase.from("reservations").delete().eq("id", id);
  revalidatePath("/admin");
}

export async function deleteSubscriber(formData: FormData) {
  const id = formData.get("id");
  if (typeof id !== "string") return;

  const supabase = await requireAdmin();
  await supabase.from("subscribers").delete().eq("id", id);
  revalidatePath("/admin");
}

// The database lets nobody signed in update a reservation, admins included,
// so each of these checks who is asking and then writes as the server.
export async function updateBooking(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const intent = formData.get("intent");
  const now = new Date().toISOString();
  const table = getSupabaseAdminClient().from("reservations");

  if (intent === "cancel") {
    const { data: booking } = await table
      .select("total_usd")
      .eq("id", id)
      .single<{ total_usd: number }>()
      .throwOnError();
    const { data } = await table
      .update({
        cancelled_at: now,
        cancelled_by: "nahtivo",
        refund_usd: booking.total_usd,
      })
      .eq("id", id)
      .eq("payment_status", "paid")
      .is("cancelled_at", null)
      .select("id")
      .throwOnError();
    if (data.length > 0) after(() => sendBookingEmails(id, "cancelled"));
  } else if (intent === "refunded") {
    const { data } = await table
      .update({ refunded_at: now })
      .eq("id", id)
      .gt("refund_usd", 0)
      .is("refunded_at", null)
      .select("id")
      .throwOnError();
    if (data.length > 0) after(() => sendBookingEmails(id, "refunded"));
  } else if (intent === "guide-paid" || intent === "guide-unpaid") {
    await table
      .update({ guide_paid_at: intent === "guide-paid" ? now : null })
      .eq("id", id)
      .eq("payment_status", "paid")
      .throwOnError();
  }

  revalidatePath("/admin");
}

export async function sendTestEmail() {
  await requireAdmin();
  const { ok, error } = await sendEmail({
    to: notifyEmails(),
    key: `test/${Date.now()}`,
    subject: "Correo de prueba de Nahtivo",
    ...renderEmail({
      title: "Los correos funcionan",
      intro: "Así te van a llegar los avisos de cada reserva.",
      rows: [["Para", notifyEmails().join(", ")]],
    }),
  });
  redirect(
    `/admin/conexiones?correo=${ok ? "enviado" : encodeURIComponent(error ?? "error")}`,
  );
}
