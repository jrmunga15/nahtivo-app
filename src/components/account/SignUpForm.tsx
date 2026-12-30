"use client";

import Link from "next/link";
import {
  startTransition,
  useActionState,
  useEffect,
  useState,
  type FormEvent,
} from "react";
import Field from "@/components/Field";
import AccountScreen from "@/components/account/AccountScreen";
import { accountButton, accountLink, accountSecondButton } from "@/components/account/styles";
import PasswordField from "@/components/account/PasswordField";
import {
  signUpErrors,
  type AccountErrors,
  type SignUpField,
} from "@/lib/account-errors";
import { cleanEmail } from "@/lib/contact";
import { focusField } from "@/lib/focus-field";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { createAccount, type SignUpState } from "@/lib/sign-up-actions";
import { whatsAppUrl } from "@/lib/social";

// In the order they appear, so the first one with an error gets the focus.
const fieldIds: Record<SignUpField, string> = {
  fullName: "signup-name",
  email: "signup-email",
  password: "signup-password",
};
const order = Object.keys(fieldIds) as SignUpField[];

export default function SignUpForm({
  locale,
  dict,
  redirectTo,
  loginHref,
}: {
  locale: Locale;
  dict: Dictionary;
  redirectTo: string;
  loginHref: string;
}) {
  const t = dict.account.signUp;
  const reset = dict.account.reset;
  const messages: Record<string, string> = {
    ...t.errors,
    ...dict.reservation.find.errors,
  };

  const [values, setValues] = useState({ fullName: "", email: "", password: "" });
  const [errors, setErrors] = useState<AccountErrors>({});
  // "Fix my email" goes back to the form with everything still typed in.
  const [fixing, setFixing] = useState(false);
  const [state, send, pending] = useActionState<
    SignUpState,
    Record<string, unknown>
  >(async (previous, next) => {
    const result = await createAccount(previous, next);
    setErrors(result.errors ?? {});
    setFixing(false);
    return result;
  }, { sent: 0 });

  const focusFirst = (next: AccountErrors) => {
    const first = order.find((key) => next[key]);
    if (first) focusField(fieldIds[first]);
    return Boolean(first);
  };
  useEffect(() => {
    if (state.errors) focusFirst(state.errors);
  }, [state]);
  useEffect(() => {
    if (fixing) focusField(fieldIds.email);
  }, [fixing]);

  const submit = () =>
    startTransition(() => send({ ...values, locale, redirectTo }));
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const next = signUpErrors(values);
    setErrors(next);
    if (!focusFirst(next)) submit();
  };

  if (state.sent > 0 && !fixing) {
    const [before, after] = t.sentBody.split("{email}");
    return (
      <AccountScreen
        focusTitle
        title={t.sentTitle}
        body={
          <p>
            {before}
            <strong>{cleanEmail(values.email)}</strong>
            {after}
          </p>
        }
      >
        <p className="text-xl">{reset.notArrived}</p>
        <button
          type="button"
          onClick={submit}
          disabled={pending}
          className={`mt-5 ${accountSecondButton}`}
        >
          {pending ? reset.sending : reset.sendAgain}
        </button>
        <p role="status" className="text-lg font-bold">
          {state.sent > 1 && !pending && (
            <span className="mt-3 block">{reset.sentAgain}</span>
          )}
        </p>
        <div className="mt-4 flex flex-col items-start">
          <button
            type="button"
            onClick={() => setFixing(true)}
            className={accountLink}
          >
            {t.fixEmail}
          </button>
          <a href={whatsAppUrl} className={accountLink}>
            {reset.help}
          </a>
        </div>
      </AccountScreen>
    );
  }

  const field = (key: SignUpField) => {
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

  return (
    <AccountScreen title={t.title} body={<p>{t.subtitle}</p>}>
      <form onSubmit={handleSubmit} noValidate>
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
            hint={errors.email ? undefined : t.emailHint}
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={254}
          />
          <PasswordField
            {...field("password")}
            dict={dict}
            label={t.passwordLabel}
            hint={errors.password ? undefined : reset.newHint}
            autoComplete="new-password"
          />
        </div>
        {state.error && !pending && (
          <p role="alert" className="mt-5 text-lg font-bold text-red-700">
            {messages[state.error] ?? messages.generic}
          </p>
        )}
        <button type="submit" disabled={pending} className={accountButton}>
          {pending ? t.submitting : t.submit}
        </button>
      </form>
      <div className="mt-4 flex flex-col items-start">
        <Link href={loginHref} className={accountLink}>
          {t.haveAccount}
        </Link>
        {state.error && (
          <a href={whatsAppUrl} className={accountLink}>
            {reset.help}
          </a>
        )}
      </div>
    </AccountScreen>
  );
}
