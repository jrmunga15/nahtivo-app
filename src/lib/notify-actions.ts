"use server";

import { cleanEmail, emailError } from "@/lib/contact";
import { getSupabaseAdminClient } from "@/lib/supabase-admin";
import { allowAttempt, visitorFingerprint } from "@/lib/visitor";

export type NotifyState = { email: string; done?: boolean; error?: string };

// Saves who wants to hear about the first dates, in the same list as the
// waitlist. Signing up twice looks the same, but keeps one row.
export async function notifyMe(
  _previous: NotifyState,
  formData: FormData,
): Promise<NotifyState> {
  const email = cleanEmail(formData.get("email"));
  const error = emailError(email);
  if (error) return { email, error };

  try {
    if (!(await allowAttempt("notify", await visitorFingerprint(), 10, 60))) {
      return { email, error: "tooMany" };
    }
    const supabase = getSupabaseAdminClient();
    const { data } = await supabase
      .from("subscribers")
      .select("id")
      .eq("email", email)
      .eq("interest", "tourist")
      .limit(1)
      .throwOnError();
    if (!data?.length) {
      await supabase
        .from("subscribers")
        .insert({ full_name: "", email, interest: "tourist" })
        .throwOnError();
    }
    return { email, done: true };
  } catch (cause) {
    console.error("Could not save the notice request", cause);
    return { email, error: "generic" };
  }
}
