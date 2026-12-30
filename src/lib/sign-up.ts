import "server-only";
import { randomUUID } from "node:crypto";
import { isAuthApiError } from "@supabase/supabase-js";
import { loginPath } from "@/lib/contact";
import { SITE_URL, renderEmail, sendEmail } from "@/lib/email";
import { isKeyExpired, readEmailKey, writeEmailKey } from "@/lib/email-key";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { firstName } from "@/lib/names";
import { getSupabaseAdminClient } from "@/lib/supabase-admin";
import { fingerprint } from "@/lib/visitor";

type Request = {
  email: string;
  locale: Locale;
  redirectTo: string;
  // Missing when only the link has to be sent again.
  account?: { fullName: string; password: string };
};

// Call it inside after(): the page must answer the same, and as fast, whether
// or not the email already has an account.
export async function sendSignUpEmail({
  email,
  locale,
  redirectTo,
  account,
}: Request) {
  try {
    const admin = getSupabaseAdminClient();
    const { signUp } = (await getDictionary(locale)).account;

    const newLink = () =>
      admin.auth.admin.generateLink({
        type: "signup",
        email,
        password: account?.password ?? randomUUID(),
        options: account && { data: { full_name: account.fullName } },
      });

    // Supabase creates the account here, unless it was waiting to be confirmed.
    let { data, error } = await newLink();
    if (isAuthApiError(error) && error.code === "email_exists") {
      const t = signUp.existsEmail;
      await sendEmail({
        to: [email],
        subject: t.subject,
        ...renderEmail({
          title: t.title,
          intro: t.intro,
          rows: [],
          buttons: [
            { label: t.button, href: SITE_URL + loginPath(redirectTo, locale) },
          ],
          note: t.note,
        }),
        key: `account-exists-${fingerprint(email)}-${Date.now()}`,
      });
      return;
    }
    if (error) throw error;

    // An account that was waiting keeps its first password. Whoever signs up
    // last must win, or a stranger could leave their own password in there.
    // Changing it cancels the link, so another one is needed.
    if (account && data.user) {
      const { error: passwordError } = await admin.auth.admin.updateUserById(
        data.user.id,
        { password: account.password },
      );
      if (passwordError) throw passwordError;
      await admin
        .from("profiles")
        .update({ full_name: account.fullName })
        .eq("id", data.user.id)
        .throwOnError();
      ({ data, error } = await newLink());
      if (error) throw error;
    }
    const { user, properties } = data;
    if (!user || !properties) throw new Error("Supabase sent no link");

    const askedAt = Date.parse(user.confirmation_sent_at ?? "");
    const query = new URLSearchParams({
      clave: writeEmailKey("sign-up", {
        userId: user.id,
        askedAt,
        tokenHash: properties.hashed_token,
      }),
      redirect: redirectTo,
    });
    const t = signUp.confirmEmail;
    const name = firstName(user.user_metadata.full_name);
    await sendEmail({
      to: [email],
      subject: t.subject,
      ...renderEmail({
        title: name ? t.title.replace("{name}", name) : t.titleNoName,
        intro: t.intro,
        rows: [],
        buttons: [
          {
            label: t.button,
            href: `${SITE_URL}/${locale}/cuenta/confirmar?${query}`,
          },
        ],
        note: t.note,
      }),
      key: `sign-up-${user.id}-${askedAt}`,
    });
  } catch (error) {
    console.error("Sign-up email failed", error);
  }
}

// Checks a link without using it up: some email programs open every link to
// scan it.
export async function readSignUpKey(value: unknown) {
  const key = readEmailKey("sign-up", value);
  if (!key) return null;
  const { data, error } =
    await getSupabaseAdminClient().auth.admin.getUserById(key.userId);
  if (error) {
    if (isAuthApiError(error) && error.code === "user_not_found") return null;
    throw error;
  }
  const { user } = data;
  if (!user.email) return null;

  const isNewest =
    Date.parse(user.confirmation_sent_at ?? "") === key.askedAt;
  return {
    email: user.email,
    userId: user.id,
    tokenHash: key.tokenHash,
    state: user.email_confirmed_at
      ? ("confirmed" as const)
      : isNewest && !isKeyExpired(key)
        ? ("ready" as const)
        : ("old" as const),
  };
}
