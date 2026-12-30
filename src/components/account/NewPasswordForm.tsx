"use client";

import { useActionState, useState } from "react";
import AccountScreen from "@/components/account/AccountScreen";
import { accountButton } from "@/components/account/styles";
import AskResetForm from "@/components/account/AskResetForm";
import PasswordField from "@/components/account/PasswordField";
import { useFocusOnError } from "@/lib/focus-field";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { saveNewPassword, type NewPasswordState } from "@/lib/password-actions";

export default function NewPasswordForm({
  locale,
  dict,
  email,
  resetKey,
  redirectTo,
  loginHref,
}: {
  locale: Locale;
  dict: Dictionary;
  email: string;
  resetKey: string;
  redirectTo: string;
  loginHref: string;
}) {
  const t = dict.account.reset;
  const messages: Record<string, string> = dict.account.signUp.errors;
  const [password, setPassword] = useState("");
  const [state, action, pending] = useActionState<NewPasswordState, FormData>(
    saveNewPassword,
    {},
  );
  useFocusOnError("new-password", state);

  if (state.badLink) {
    return (
      <AskResetForm
        badLink
        focusTitle
        locale={locale}
        dict={dict}
        redirectTo={redirectTo}
        loginHref={loginHref}
      />
    );
  }

  const [before, after] = t.newBody.split("{email}");
  return (
    <AccountScreen
      title={t.newTitle}
      body={
        <p>
          {before}
          <strong>{email}</strong>
          {after}
        </p>
      }
    >
      <form action={action} noValidate>
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="clave" value={resetKey} />
        <input type="hidden" name="redirect" value={redirectTo} />
        {/* So password managers save it under the right account. */}
        <input
          type="text"
          name="username"
          autoComplete="username"
          value={email}
          readOnly
          hidden
        />
        <PasswordField
          dict={dict}
          id="new-password"
          name="password"
          label={t.newLabel}
          hint={state.error ? undefined : t.newHint}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={state.error && (messages[state.error] ?? messages.generic)}
        />
        <button disabled={pending} className={accountButton}>
          {pending ? t.saving : t.save}
        </button>
      </form>
    </AccountScreen>
  );
}
