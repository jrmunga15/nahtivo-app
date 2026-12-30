"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Field from "@/components/Field";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { cleanEmail, emailError } from "@/lib/contact";
import { focusField } from "@/lib/focus-field";

type FieldErrors = { email?: string; password?: string };

export default function SignInForm({
  dict,
  redirectTo,
  signUpHref,
}: {
  dict: Dictionary;
  redirectTo: string;
  signUpHref: string;
}) {
  const t = dict.account.signIn;
  const messages: Record<string, string> = {
    ...dict.account.signUp.errors,
    ...t.errors,
  };
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [genericError, setGenericError] = useState<string | null>(null);

  const showErrors = (next: FieldErrors) => {
    setErrors(next);
    if (next.email) focusField("signin-email");
    else if (next.password) focusField("signin-password");
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setGenericError(null);

    const next: FieldErrors = {};
    const invalidEmail = emailError(cleanEmail(email));
    if (invalidEmail) next.email = invalidEmail;
    if (!password) next.password = "required";
    showErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/account/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        if (data.error === "invalidCredentials") {
          showErrors({ password: data.error });
        } else if (data.error === "emailNotConfirmed") {
          showErrors({ email: data.error });
        } else {
          setGenericError(messages[data.error] ?? messages.generic);
        }
        return;
      }

      router.push(redirectTo);
      router.refresh();
    } catch {
      setGenericError(messages.generic);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-2xl border border-bosque/10 bg-white p-5 text-bosque sm:p-6"
    >
      <div className="space-y-5">
        <Field
          id="signin-email"
          label={t.emailLabel}
          type="email"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setErrors((current) => ({ ...current, email: undefined }));
          }}
          error={errors.email && messages[errors.email]}
        />
        <Field
          id="signin-password"
          label={t.passwordLabel}
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setErrors((current) => ({ ...current, password: undefined }));
          }}
          error={errors.password && messages[errors.password]}
        />
      </div>

      {genericError && (
        <p role="alert" className="mt-5 text-lg font-bold text-red-700">
          {genericError}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="mt-6 w-full rounded-full bg-acento px-6 py-3 text-lg font-semibold text-bosque transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {submitting ? t.submitting : t.submit}
      </button>

      <p className="mt-3 text-center text-[17px] text-bosque/80">
        {t.noAccount}{" "}
        <Link
          href={signUpHref}
          className="inline-flex min-h-11 items-center font-semibold text-rios underline underline-offset-4"
        >
          {t.signUpLink}
        </Link>
      </p>
    </form>
  );
}
