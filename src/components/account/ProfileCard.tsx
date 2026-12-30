"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import Field from "@/components/Field";
import { accountButton, accountLink } from "@/components/account/styles";
import { profileErrors, type AccountErrors } from "@/lib/account-errors";
import { focusField } from "@/lib/focus-field";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { whatsAppUrl } from "@/lib/social";

// Shows the details as text. The form only opens for whoever wants to change
// them.
export default function ProfileCard({
  dict,
  email,
  fullName,
  phone,
  passwordHref,
}: {
  dict: Dictionary;
  email: string;
  fullName: string;
  phone: string;
  // Missing while the site can't send emails.
  passwordHref?: string;
}) {
  const t = dict.account.dashboard;
  const signUp = dict.account.signUp;
  const messages: Record<string, string> = signUp.errors;
  const router = useRouter();

  const [saved, setSaved] = useState({ fullName, phone });
  const [values, setValues] = useState(saved);
  const [editing, setEditing] = useState(false);
  const [errors, setErrors] = useState<AccountErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<"saved" | "failed" | null>(null);

  const open = () => {
    setValues(saved);
    setErrors({});
    setMessage(null);
    setEditing(true);
    focusField("profile-name");
  };
  const close = () => {
    setEditing(false);
    focusField("profile-edit");
  };

  const showErrors = (next: AccountErrors) => {
    setErrors(next);
    if (next.fullName) focusField("profile-name");
    else if (next.phone) focusField("profile-phone");
    return Boolean(next.fullName || next.phone);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setMessage(null);
    if (showErrors(profileErrors(values))) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        if (!showErrors(data.errors ?? {})) setMessage("failed");
        return;
      }
      setSaved({
        fullName: values.fullName.trim(),
        phone: values.phone.trim(),
      });
      setMessage("saved");
      close();
      router.refresh();
    } catch {
      setMessage("failed");
    } finally {
      setSubmitting(false);
    }
  };

  const field = (key: "fullName" | "phone") => {
    const code = errors[key];
    return {
      value: values[key],
      onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
        const { value } = e.target;
        setValues((current) => ({ ...current, [key]: value }));
        setErrors((current) => ({ ...current, [key]: undefined }));
      },
      error: code && (messages[code] ?? messages.generic),
    };
  };
  const row = (label: string, value: string) => (
    <div>
      <dt>{label}</dt>
      <dd className="text-xl font-bold wrap-anywhere">{value}</dd>
    </div>
  );

  return (
    <div className="rounded-2xl border-4 border-bosque bg-white p-5 sm:p-7">
      <p role="status" className="text-lg font-bold text-verde">
        {message === "saved" && (
          <span className="mb-4 block">{t.profileSaved}</span>
        )}
      </p>
      {editing ? (
        <form onSubmit={handleSubmit} noValidate>
          <div className="space-y-5">
            <Field
              {...field("fullName")}
              id="profile-name"
              label={signUp.fullNameLabel}
              autoComplete="name"
              maxLength={120}
            />
            <Field
              {...field("phone")}
              id="profile-phone"
              label={t.phoneLabel}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={30}
            />
            <div>
              <p className="text-lg font-bold">{signUp.emailLabel}</p>
              <p className="text-xl wrap-anywhere">{email}</p>
              <a href={whatsAppUrl} className={accountLink}>
                {t.changeEmail}
              </a>
            </div>
          </div>
          {message === "failed" && (
            <p role="alert" className="mt-5 text-lg font-bold text-red-700">
              {messages.generic}
            </p>
          )}
          <button type="submit" disabled={submitting} className={accountButton}>
            {submitting ? t.savingProfile : t.saveProfile}
          </button>
          <button type="button" onClick={close} className={`mt-3 ${accountLink}`}>
            {t.keepProfile}
          </button>
        </form>
      ) : (
        <>
          <dl className="grid gap-4">
            {row(t.nameRow, saved.fullName)}
            {row(t.phoneLabel, saved.phone || t.noPhone)}
            {row(t.emailRow, email)}
          </dl>
          <p className="mt-3 text-lg text-bosque/80">{t.profileUse}</p>
          <div className="mt-2 flex flex-col items-start">
            <button
              type="button"
              id="profile-edit"
              onClick={open}
              className={accountLink}
            >
              {t.editProfile}
            </button>
            {passwordHref && (
              <Link href={passwordHref} className={accountLink}>
                {t.changePassword}
              </Link>
            )}
          </div>
        </>
      )}
    </div>
  );
}
