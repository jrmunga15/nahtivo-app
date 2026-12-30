"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { signUpErrors, type AccountErrors } from "@/lib/account-errors";
import { cleanEmail, safeRedirect } from "@/lib/contact";
import { isEmailConfigured } from "@/lib/email";
import { readSignUpKey, sendSignUpEmail } from "@/lib/sign-up";
import { SIGN_UP_COOKIE } from "@/lib/sign-up-cookie";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { allowAttempt, fingerprint, visitorFingerprint } from "@/lib/visitor";

const readLocale = (value: unknown) => (value === "en" ? "en" : "es");

// Nobody can fill someone else's inbox: past this it only looks sent.
const mayEmail = (email: string) =>
  allowAttempt("signup-email", fingerprint(email), 3, 60);

export type SignUpState = {
  // How many times it was sent, to say so when it is sent again.
  sent: number;
  errors?: AccountErrors;
  error?: string;
};

export async function createAccount(
  previous: SignUpState,
  values: Record<string, unknown>,
): Promise<SignUpState> {
  const errors = signUpErrors(values);
  if (Object.keys(errors).length > 0) return { sent: 0, errors };
  if (!isEmailConfigured()) return { sent: 0, error: "emailDown" };
  if (!(await allowAttempt("signup", await visitorFingerprint(), 10, 60))) {
    return { sent: 0, error: "tooMany" };
  }

  const locale = readLocale(values.locale);
  const email = cleanEmail(values.email);
  if (await mayEmail(email)) {
    after(() =>
      sendSignUpEmail({
        email,
        locale,
        redirectTo: safeRedirect(values.redirectTo, `/${locale}/cuenta`),
        account: {
          fullName: String(values.fullName).trim().slice(0, 120),
          password: String(values.password),
        },
      }),
    );
  }

  // Lets the link open the account straight away in this same browser.
  (await cookies()).set(SIGN_UP_COOKIE, fingerprint(email), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60,
    path: "/",
  });
  return { sent: previous.sent + 1 };
}

export type ConfirmState = { sent?: boolean; badLink?: boolean; error?: string };

export async function confirmEmail(
  _previous: ConfirmState,
  formData: FormData,
): Promise<ConfirmState> {
  const locale = readLocale(formData.get("locale"));
  const account = `/${locale}/cuenta`;
  const redirectTo = safeRedirect(formData.get("redirect"), account);

  const link = await readSignUpKey(formData.get("clave"));
  if (link?.state !== "ready") return { badLink: true };

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.verifyOtp({
    type: "signup",
    token_hash: link.tokenHash,
  });
  if (error) {
    console.error("Confirming an email failed", error);
    return error.code === "otp_expired" ? { badLink: true } : { error: "generic" };
  }
  (await cookies()).delete(SIGN_UP_COOKIE);
  redirect(redirectTo === account ? `${account}?estado=lista` : redirectTo);
}

export async function sendSignUpLinkAgain(
  _previous: ConfirmState,
  formData: FormData,
): Promise<ConfirmState> {
  const locale = readLocale(formData.get("locale"));
  const link = await readSignUpKey(formData.get("clave"));
  if (link?.state !== "old") return { error: "generic" };
  if (!isEmailConfigured()) return { error: "emailDown" };

  if (await mayEmail(link.email)) {
    after(() =>
      sendSignUpEmail({
        email: link.email,
        locale,
        redirectTo: safeRedirect(
          formData.get("redirect"),
          `/${locale}/cuenta`,
        ),
      }),
    );
  }
  return { sent: true };
}
