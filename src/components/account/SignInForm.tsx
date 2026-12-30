"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Field from "@/components/Field";
import { accountButton, accountLink } from "@/components/account/AccountScreen";
import PasswordField from "@/components/account/PasswordField";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { cleanEmail, emailError } from "@/lib/contact";
import { focusField } from "@/lib/focus-field";

type FieldErrors = { email?: string; password?: string };

export default function SignInForm({
  dict,
  redirectTo,
  signUpHref,
  resetHref,
  findHref,
}: {
  dict: Dictionary;
  redirectTo: string;
  signUpHref: string;
  // Missing while the site can't send emails.
  resetHref?: string;
  findHref: string;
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
        <PasswordField
          dict={dict}
          id="signin-password"
          label={t.passwordLabel}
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

      <button type="submit" disabled={submitting} className={accountButton}>
        {submitting ? t.submitting : t.submit}
      </button>

      <div className="mt-4 flex flex-col items-start">
        {resetHref && (
          <Link href={resetHref} className={accountLink}>
            {t.forgot}
          </Link>
        )}
        <Link href={signUpHref} className={accountLink}>
          {t.createAccount}
        </Link>
        <Link href={findHref} className={accountLink}>
          {t.findBooking}
        </Link>
      </div>
    </form>
  );
}
