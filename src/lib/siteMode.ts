// Waitlist mode is ON by default: the public site shows only a waitlist page.
// Set WAITLIST_MODE=off (Vercel env var + redeploy, or .env.local) to reopen
// the full site.
export function isWaitlistMode() {
  return process.env.WAITLIST_MODE !== "off";
}
