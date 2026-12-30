import { NextResponse } from "next/server";
import { cleanEmail } from "@/lib/contact";
import { createServerSupabaseClient } from "@/lib/supabase-server";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);

  if (!body || typeof body !== "object") {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const { email, password } = body as Record<string, unknown>;

  if (typeof email !== "string" || typeof password !== "string") {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: cleanEmail(email),
    password,
  });

  if (error) {
    // Only blame the password when it was the password: Supabase also fails
    // when it is down or gets too many tries.
    const code =
      error.code === "invalid_credentials"
        ? "invalidCredentials"
        : error.code === "email_not_confirmed"
          ? "emailNotConfirmed"
          : error.status === 429
            ? "tooMany"
            : "generic";
    if (code === "generic") console.error("Login failed", error.code);
    return NextResponse.json(
      { ok: false, error: code },
      { status: code === "generic" ? 500 : code === "tooMany" ? 429 : 401 },
    );
  }

  return NextResponse.json({ ok: true });
}
