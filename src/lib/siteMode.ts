import type { Locale } from "./i18n/config";

// Waitlist mode is ON by default: the public site shows only a waitlist page.
// Set WAITLIST_MODE=off (Vercel env var + redeploy, or .env.local) to reopen
// the full site.
export function isWaitlistMode() {
  return process.env.WAITLIST_MODE !== "off";
}

// While the waitlist page takes the home address, the new home lives at
// /inicio, where only admins can open it.
export const homePath = (locale: Locale) =>
  isWaitlistMode() ? `/${locale}/inicio` : `/${locale}`;
