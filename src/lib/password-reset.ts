import "server-only";
import { isAuthApiError } from "@supabase/supabase-js";
import { SITE_URL, renderEmail, sendEmail } from "@/lib/email";
import { isKeyExpired, readEmailKey, writeEmailKey } from "@/lib/email-key";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { getSupabaseAdminClient } from "@/lib/supabase-admin";

// Call it inside after(): the page must answer the same, and as fast, whether
// or not the account exists.
export async function sendResetLink(
  email: string,
  locale: Locale,
  redirectTo: string,
) {
  try {
    const { data, error } = await getSupabaseAdminClient().auth.admin.generateLink(
      { type: "recovery", email },
    );
    if (isAuthApiError(error) && error.code === "user_not_found") return;
    if (error) throw error;

    const { user, properties } = data;
    const askedAt = Date.parse(user.recovery_sent_at ?? "");
    const query = new URLSearchParams({
      clave: writeEmailKey("password-reset", {
        userId: user.id,
        askedAt,
        tokenHash: properties.hashed_token,
      }),
      redirect: redirectTo,
    });

    const t = (await getDictionary(locale)).account.reset.email;
    await sendEmail({
      to: [email],
      subject: t.subject,
      ...renderEmail({
        title: t.title,
        intro: t.intro,
        rows: [],
        buttons: [
          {
            label: t.button,
            href: `${SITE_URL}/${locale}/cuenta/clave?${query}`,
          },
        ],
        note: t.note,
      }),
      key: `password-reset-${user.id}-${askedAt}`,
    });
  } catch (error) {
    console.error("Password reset email failed", error);
  }
}

// Checks a link without using it up: some email programs open every link to
// scan it. Only verifyOtp, when the new password is saved, spends the code.
export async function readResetKey(key: unknown) {
  const read = readEmailKey("password-reset", key);
  if (!read || isKeyExpired(read)) return null;
  const { userId, askedAt, tokenHash } = read;

  const { data, error } =
    await getSupabaseAdminClient().auth.admin.getUserById(userId);
  if (error) {
    if (isAuthApiError(error) && error.code === "user_not_found") return null;
    throw error;
  }
  const { user } = data;
  // A newer link replaces this one, and saving a password uses it up.
  const isNewest = Date.parse(user.recovery_sent_at ?? "") === askedAt;
  const isUsed = Number(user.app_metadata.password_reset_at) >= askedAt;
  if (!user.email || !isNewest || isUsed) return null;

  return { userId, email: user.email, tokenHash };
}
