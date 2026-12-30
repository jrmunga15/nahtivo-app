import "server-only";
import { redirect } from "next/navigation";
import { getCurrentUser } from "./account";

// proxy.ts already guards /admin, but server actions can be called directly,
// so every one of them must check again.
export async function requireAdmin() {
  const { supabase, user, profile } = await getCurrentUser();
  if (!user || !profile?.is_admin) redirect("/admin/login");
  return supabase;
}
