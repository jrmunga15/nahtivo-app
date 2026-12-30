"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import Field from "@/components/Field";
import AccountScreen from "@/components/account/AccountScreen";
import { accountButton, accountLink, accountSecondButton } from "@/components/account/styles";
import { useFocusOnError } from "@/lib/focus-field";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { askForReset } from "@/lib/password-actions";
import { whatsAppUrl } from "@/lib/social";

type Props = {
  locale: Locale;
  dict: Dictionary;
  redirectTo: string;
  loginHref: string;
  // Opened from a link that no longer works.
  badLink?: boolean;
  // Filled in for someone who is signed in.
  email?: string;
  focusTitle?: boolean;
};

// "Try another email" starts over with a new key, which forgets everything.
export default function AskResetForm(props: Props) {
  const [round, setRound] = useState(0);
  return (
    <AskReset
      key={round}
      {...props}
      focusTitle={props.focusTitle || round > 0}
      startOver={() => setRound(round + 1)}
    />
  );
}

function AskReset({
  locale,
  dict,
  redirectTo,
  loginHref,
  badLink = false,
  email = "",
  focusTitle = false,
  startOver,
}: Props & { startOver: () => void }) {
  const t = dict.account.reset;
  const [state, action, pending] = useActionState(askForReset, {
    email,
    sent: 0,
  });
  useFocusOnError("reset-email", state);
  const messages: Record<string, string> = {
    ...dict.booking.errors,
    ...dict.reservation.find.errors,
  };
  const hidden = (
    <>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="redirect" value={redirectTo} />
    </>
  );

  if (state.sent > 0) {
    const [before, after] = t.sentBody.split("{email}");
    return (
      <AccountScreen
        focusTitle
        title={t.sentTitle}
        body={
          <p>
            {before}
            <strong>{state.email}</strong>
            {after}
          </p>
        }
      >
        <p className="text-xl">{t.notArrived}</p>
        <form action={action}>
          {hidden}
          <input type="hidden" name="email" value={state.email} />
          <button
            disabled={pending}
            className={`mt-5 ${accountSecondButton}`}
          >
            {pending ? t.sending : t.sendAgain}
          </button>
        </form>
        <p role="status" className="text-lg font-bold">
          {state.sent > 1 && !pending && (
            <span className="mt-3 block">{t.sentAgain}</span>
          )}
        </p>
        <div className="mt-4 flex flex-col items-start">
          <button type="button" onClick={startOver} className={accountLink}>
            {dict.reservation.find.tryOther}
          </button>
          <a href={whatsAppUrl} className={accountLink}>
            {t.help}
          </a>
        </div>
      </AccountScreen>
    );
  }

  return (
    <AccountScreen
      focusTitle={focusTitle}
      title={badLink ? t.badLinkTitle : t.askTitle}
      body={<p>{badLink ? t.badLinkBody : t.askBody}</p>}
    >
      <form action={action} noValidate>
        {hidden}
        <Field
          key={state.email}
          id="reset-email"
          name="email"
          label={dict.account.signIn.emailLabel}
          type="email"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={254}
          defaultValue={state.email}
          error={state.error && (messages[state.error] ?? messages.generic)}
        />
        <button disabled={pending} className={accountButton}>
          {pending ? t.sending : badLink ? t.askAnother : t.ask}
        </button>
      </form>
      <div className="mt-4 flex flex-col items-start">
        <Link href={loginHref} className={accountLink}>
          {t.backToLogin}
        </Link>
        {state.error && ["tooMany", "emailDown"].includes(state.error) && (
          <a href={whatsAppUrl} className={accountLink}>
            {t.help}
          </a>
        )}
      </div>
    </AccountScreen>
  );
}
