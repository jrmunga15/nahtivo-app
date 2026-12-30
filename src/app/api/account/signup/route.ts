import { NextResponse } from "next/server";
import { signUpErrors } from "@/lib/account-errors";
import { cleanEmail } from "@/lib/contact";
import { createServerSupabaseClient } from "@/lib/supabase-server";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);

  if (!body || typeof body !== "object") {
    return NextResponse.json({ ok: false, errors: {} }, { status: 400 });
  }

  const { fullName, email, phone, password, confirmPassword } = body as Record<
    string,
    unknown
  >;

  const errors = signUpErrors({
    fullName,
    email,
    phone,
    password,
    confirmPassword,
  });

  if (Object.keys(errors).length > 0) {
    return NextResponse.json({ ok: false, errors }, { status: 400 });
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail(email),
    password: password as string,
    options: {
      data: {
        full_name: String(fullName).trim(),
        phone: String(phone).trim(),
      },
    },
  });

  if (error) {
    const isDuplicate = /already registered|already exists/i.test(
      error.message,
    );
    return NextResponse.json(
      {
        ok: false,
        errors: isDuplicate ? { email: "emailInUse" } : {},
        error: isDuplicate ? undefined : "signup_failed",
      },
      { status: isDuplicate ? 409 : 500 },
    );
  }

  return NextResponse.json({ ok: true, needsEmailConfirmation: !data.session });
}
