import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { getSupabaseAdminClient } from "@/lib/supabase-admin";

// Limits count people without storing who they are: only this fingerprint
// reaches the database, and it can't be turned back into the original.
export const fingerprint = (value: string) =>
  createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY ?? "")
    .update(value)
    .digest("hex")
    .slice(0, 32);

// Vercel sets x-real-ip itself, so visitors can't fake it. One IPv6 customer
// owns a whole /64 block, so only that part counts.
export async function visitorFingerprint() {
  const h = await headers();
  const ip =
    h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "";
  return fingerprint(
    ip.includes(":") ? ip.split(":").slice(0, 4).join(":") : ip,
  );
}

export async function allowAttempt(
  kind: "book-date" | "book" | "find-email" | "find" | "cancel" | "notify" | "reset" | "reset-email" | "signup" | "signup-email",
  who: string,
  max: number,
  minutes: number,
) {
  const { data } = await getSupabaseAdminClient()
    .rpc("allow_attempt", {
      p_kind: kind,
      p_who: who,
      p_max: max,
      p_minutes: minutes,
    })
    .throwOnError();
  return data === true;
}
