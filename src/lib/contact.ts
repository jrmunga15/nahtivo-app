const phonePattern = /^[0-9+()\s-]{7,30}$/;

export const isPhone = (value: unknown) =>
  typeof value === "string" && phonePattern.test(value.trim());

// Bookings are looked up by email, so it is always stored the same way.
export const cleanEmail = (value: unknown) =>
  typeof value === "string" ? value.trim().toLowerCase() : "";

export function emailError(email: string) {
  if (!email) return "required";
  if (/^[^\s@]+@[^\s@.]+$/.test(email)) return "emailEnding";
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)
    ? null
    : "invalidEmail";
}

// "pr•••@correo.com": enough to recognize your own, not to learn someone's.
export function maskEmail(email: string) {
  const [name, domain] = email.split("@");
  return `${name.slice(0, name.length > 3 ? 2 : 1)}•••@${domain}`;
}

// Only pages of this site: a login link must never lead anywhere else.
export const safeRedirect = (value: unknown, fallback: string) =>
  typeof value === "string" && /^\/(es|en)(\/[^\\\s]*)?$/.test(value)
    ? value
    : fallback;

// Where to go once signed in. "/admin" is there for whoever forgot the
// password on the panel's own login page.
export const afterLogin = (value: unknown, locale: string) =>
  value === "/admin" ? value : safeRedirect(value, `/${locale}/cuenta`);

export const loginPath = (redirectTo: string, locale: string) =>
  redirectTo === "/admin"
    ? "/admin/login"
    : `/${locale}/cuenta/ingresar?${new URLSearchParams({ redirect: redirectTo })}`;
