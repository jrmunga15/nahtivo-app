import { NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/supabase";

// Called once a day by the Vercel cron in vercel.json. Supabase pauses free
// projects that go about a week without database activity, and while paused the
// waitlist form can't save anyone. Uses the public key, so RLS returns no rows:
// reaching the database is all that matters.
export async function GET() {
  const { error } = await getSupabaseClient()
    .from("subscribers")
    .select("id")
    .limit(1);

  if (error) {
    console.error("Supabase keep-alive failed", error);
    return NextResponse.json({ ok: false }, { status: 503 });
  }

  return NextResponse.json({ ok: true });
}
