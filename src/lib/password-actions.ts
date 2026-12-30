"use server";

import { createClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { passwordError } from "@/lib/account-errors";
import { afterLogin, cleanEmail, emailError } from "@/lib/contact";
import { isEmailConfigured } from "@/lib/email";
import { readResetKey, sendResetLink } from "@/lib/password-reset";
import { getSupabaseAdminClient } from "@/lib/supabase-admin";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { allowAttempt, fingerprint, visitorFingerprint } from "@/lib/visitor";

const readLocale = (formData: FormData) =>
  formData.get("locale") === "en" ? "en" : "es";

export type AskState = {
  email: string;
  // How many times it was sent, to say so when it is sent again.
  sent: number;
  error?: string;
};

export async function askForReset(
  previous: AskState,
  formData: FormData,
): Promise<AskState> {
  const locale = readLocale(formData);
  const email = cleanEmail(formData.get("email"));
  const fail = (error: string) => ({ email, sent: 0, error });

  const invalid = emailError(email);
  if (invalid) return fail(invalid);
  if (!isEmailConfigured()) return fail("emailDown");
  if (!(await allowAttempt("reset", await visitorFingerprint(), 10, 60))) {
    return fail("tooMany");
  }
  // Nobody can fill someone else's inbox: past this it only looks sent.
  if (await allowAttempt("reset-email", fingerprint(email), 3, 60)) {
    const redirectTo = afterLogin(formData.get("redirect"), locale);
    after(() => sendResetLink(email, locale, redirectTo));
  }
  return { email, sent: previous.sent + 1 };
}

export type NewPasswordState = {
  error?: string;
  // The link stopped working between opening it and saving.
  badLink?: boolean;
};

export async function saveNewPassword(
  _previous: NewPasswordState,
  formData: FormData,
): Promise<NewPasswordState> {
  const locale = readLocale(formData);
  const password = formData.get("password");
  const invalid = passwordError(password);
  if (invalid || typeof password !== "string") {
    return { error: invalid ?? "required" };
  }

  const reset = await readResetKey(formData.get("clave"));
  if (!reset) return { badLink: true };

  // Spends the code. On its own client, since saving the password right after
  // closes every session, this one included.
  const { error: codeError } = await createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  ).auth.verifyOtp({ type: "recovery", token_hash: reset.tokenHash });
  if (codeError) {
    if (codeError.code === "otp_expired") return { badLink: true };
    console.error("Password reset code failed", codeError);
    return { error: "generic" };
  }

  const { error: saveError } =
    await getSupabaseAdminClient().auth.admin.updateUserById(reset.userId, {
      password,
      app_metadata: { password_reset_at: Date.now() },
    });
  if (saveError) {
    console.error("Saving the new password failed", saveError);
    return { badLink: true };
  }

  const supabase = await createServerSupabaseClient();
  const { error: loginError } = await supabase.auth.signInWithPassword({
    email: reset.email,
    password,
  });
  const redirectTo = afterLogin(formData.get("redirect"), locale);
  if (loginError) {
    console.error("Login after a password reset failed", loginError);
    redirect(
      redirectTo === "/admin" ? "/admin/login" : `/${locale}/cuenta/ingresar`,
    );
  }
  redirect(
    redirectTo === "/admin" || redirectTo === `/${locale}/cuenta`
      ? `${redirectTo}?estado=clave`
      : redirectTo,
  );
}
