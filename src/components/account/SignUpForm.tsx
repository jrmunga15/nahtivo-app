"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Field from "@/components/Field";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import {
  signUpErrors,
  type AccountErrors,
  type AccountField,
} from "@/lib/account-errors";
import { focusField } from "@/lib/focus-field";

// In the order they appear, so the first one with an error gets the focus.
const fieldIds: Record<AccountField, string> = {
  fullName: "signup-name",
  email: "signup-email",
  phone: "signup-phone",
  password: "signup-password",
  confirmPassword: "signup-confirm",
};

export default function SignUpForm({
  dict,
  redirectTo,
  loginHref,
}: {
  dict: Dictionary;
  redirectTo: string;
  loginHref: string;
}) {
  const t = dict.account.signUp;
  const messages: Record<string, string> = t.errors;
  const router = useRouter();

  const [values, setValues] = useState<Record<AccountField, string>>({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState<AccountErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [genericError, setGenericError] = useState<string | null>(null);
  const [checkEmail, setCheckEmail] = useState(false);

  // The form is replaced by this message, so take the person to it.
  const checkEmailRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (checkEmail) checkEmailRef.current?.focus();
  }, [checkEmail]);

  const showErrors = (next: AccountErrors) => {
    setErrors(next);
    const first = (Object.keys(fieldIds) as AccountField[]).find(
      (key) => next[key],
    );
    if (first) focusField(fieldIds[first]);
    return Boolean(first);
  };

  const field = (key: AccountField) => {
    const code = errors[key];
    return {
      id: fieldIds[key],
      value: values[key],
      onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
        const { value } = e.target;
        setValues((current) => ({ ...current, [key]: value }));
        setErrors((current) => ({ ...current, [key]: undefined }));
      },
      error: code && (messages[code] ?? messages.generic),
    };
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setGenericError(null);
    if (showErrors(signUpErrors(values))) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/account/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        if (!showErrors(data.errors ?? {})) setGenericError(messages.generic);
        return;
      }

      if (data.needsEmailConfirmation) {
        setCheckEmail(true);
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

  if (checkEmail) {
    return (
      <div
        ref={checkEmailRef}
        tabIndex={-1}
        className="rounded-2xl border-2 border-acento bg-acento/10 p-6 text-center text-bosque focus:outline-none"
      >
        <p className="font-heading text-xl font-bold">{t.checkEmailTitle}</p>
        <p className="mt-2 text-lg">{t.checkEmailBody}</p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-2xl border border-bosque/10 bg-white p-5 text-bosque sm:p-6"
    >
      <div className="space-y-5">
        <Field
          {...field("fullName")}
          label={t.fullNameLabel}
          autoComplete="name"
          maxLength={120}
        />
        <Field
          {...field("email")}
          label={t.emailLabel}
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={254}
        />
        <Field
          {...field("phone")}
          label={t.phoneLabel}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          maxLength={30}
        />
        <Field
          {...field("password")}
          label={t.passwordLabel}
          hint={errors.password ? undefined : t.passwordHint}
          type="password"
          autoComplete="new-password"
        />
        <Field
          {...field("confirmPassword")}
          label={t.confirmPasswordLabel}
          type="password"
          autoComplete="new-password"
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
        {t.haveAccount}{" "}
        <Link
          href={loginHref}
          className="inline-flex min-h-11 items-center font-semibold text-rios underline underline-offset-4"
        >
          {t.logInLink}
        </Link>
      </p>
    </form>
  );
}
