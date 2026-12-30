"use client";

import { useState, type FormEvent } from "react";
import Field from "@/components/Field";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { profileErrors, type AccountErrors } from "@/lib/account-errors";
import { focusField } from "@/lib/focus-field";

export default function ProfileForm({
  dict,
  email,
  initialFullName,
  initialPhone,
}: {
  dict: Dictionary;
  email: string;
  initialFullName: string;
  initialPhone: string;
}) {
  const t = dict.account.dashboard;
  const signUpT = dict.account.signUp;
  const messages: Record<string, string> = signUpT.errors;

  const [fullName, setFullName] = useState(initialFullName);
  const [phone, setPhone] = useState(initialPhone);
  const [errors, setErrors] = useState<AccountErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [genericError, setGenericError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const errorMessage = (code?: string) =>
    code && (messages[code] ?? messages.generic);

  const showErrors = (next: AccountErrors) => {
    setErrors(next);
    if (next.fullName) focusField("profile-name");
    else if (next.phone) focusField("profile-phone");
    return Boolean(next.fullName || next.phone);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setGenericError(null);
    setSaved(false);
    if (showErrors(profileErrors({ fullName, phone }))) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, phone }),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        if (!showErrors(data.errors ?? {})) setGenericError(messages.generic);
        return;
      }

      setSaved(true);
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
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          id="profile-name"
          label={signUpT.fullNameLabel}
          autoComplete="name"
          maxLength={120}
          value={fullName}
          onChange={(e) => {
            setFullName(e.target.value);
            setSaved(false);
            setErrors((current) => ({ ...current, fullName: undefined }));
          }}
          error={errorMessage(errors.fullName)}
        />
        <Field
          id="profile-phone"
          label={signUpT.phoneLabel}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          maxLength={30}
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value);
            setSaved(false);
            setErrors((current) => ({ ...current, phone: undefined }));
          }}
          error={errorMessage(errors.phone)}
        />
      </div>

      <div className="mt-5">
        <p className="mb-1.5 text-lg font-bold">{signUpT.emailLabel}</p>
        <p className="flex min-h-12 items-center rounded-lg bg-bosque/5 px-3 py-2 text-lg break-all">
          {email}
        </p>
      </div>

      {genericError && (
        <p role="alert" className="mt-5 text-lg font-bold text-red-700">
          {genericError}
        </p>
      )}
      {saved && (
        <p role="status" className="mt-5 text-lg font-bold text-verde">
          {t.profileSaved}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="mt-6 min-h-12 rounded-full bg-verde px-6 text-lg font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {submitting ? t.savingProfile : t.editProfile}
      </button>
    </form>
  );
}
