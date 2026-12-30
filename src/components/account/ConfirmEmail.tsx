"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import AccountScreen from "@/components/account/AccountScreen";
import { accountButton, accountLink } from "@/components/account/styles";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import {
  confirmEmail,
  sendSignUpLinkAgain,
  type ConfirmState,
} from "@/lib/sign-up-actions";
import { whatsAppUrl } from "@/lib/social";

type Props = {
  locale: Locale;
  dict: Dictionary;
  email: string;
  linkKey: string;
  redirectTo: string;
};

const Hidden = ({ locale, linkKey, redirectTo }: Props) => (
  <>
    <input type="hidden" name="locale" value={locale} />
    <input type="hidden" name="clave" value={linkKey} />
    <input type="hidden" name="redirect" value={redirectTo} />
  </>
);

// In the browser where the account was made it goes on by itself. Anywhere
// else someone has to tap: programs that scan links must not confirm accounts.
export default function ConfirmEmail({
  sameBrowser,
  ...props
}: Props & { sameBrowser: boolean }) {
  const { dict, email } = props;
  const t = dict.account.confirm;
  const [state, action, pending] = useActionState<ConfirmState, FormData>(
    confirmEmail,
    {},
  );
  const formRef = useRef<HTMLFormElement>(null);
  const submitted = useRef(false);
  useEffect(() => {
    if (!sameBrowser || submitted.current) return;
    submitted.current = true;
    formRef.current?.requestSubmit();
  }, [sameBrowser]);

  if (state.badLink) return <OldSignUpLink {...props} focusTitle />;

  const [before, after] = t.body.split("{email}");
  const opening = sameBrowser && !state.error;
  return (
    <AccountScreen
      title={opening ? t.openingTitle : t.title}
      body={
        opening ? (
          <p role="status">{t.openingBody}</p>
        ) : (
          <p>
            {before}
            <strong>{email}</strong>
            {after}
          </p>
        )
      }
    >
      <form ref={formRef} action={action}>
        <Hidden {...props} />
        {state.error && !pending && (
          <p role="alert" className="text-lg font-bold text-red-700">
            {dict.account.signUp.errors.generic}
          </p>
        )}
        <button disabled={pending} className={accountButton}>
          {pending ? t.submitting : t.submit}
        </button>
      </form>
      {!opening && <p className="mt-5 text-lg">{t.notYou}</p>}
    </AccountScreen>
  );
}

export function OldSignUpLink({
  focusTitle = false,
  ...props
}: Props & { focusTitle?: boolean }) {
  const { dict, email } = props;
  const t = dict.account.confirm;
  const reset = dict.account.reset;
  const [state, action, pending] = useActionState<ConfirmState, FormData>(
    sendSignUpLinkAgain,
    {},
  );
  const text = state.sent ? dict.account.signUp.sentBody : t.oldBody;
  const [before, after] = text.split("{email}");

  return (
    <AccountScreen
      focusTitle={focusTitle || state.sent}
      title={state.sent ? dict.account.signUp.sentTitle : reset.badLinkTitle}
      body={
        <p>
          {before}
          <strong>{email}</strong>
          {after}
        </p>
      }
    >
      {state.sent ? (
        <p className="text-xl">{reset.notArrived}</p>
      ) : (
        <form action={action}>
          <Hidden {...props} />
          {state.error && !pending && (
            <p role="alert" className="text-lg font-bold text-red-700">
              {state.error === "emailDown"
                ? dict.reservation.find.errors.emailDown
                : dict.account.signUp.errors.generic}
            </p>
          )}
          <button disabled={pending} className={accountButton}>
            {pending ? reset.sending : reset.askAnother}
          </button>
        </form>
      )}
      <div className="mt-4 flex flex-col items-start">
        <Link
          href={`/${props.locale}/cuenta/registro`}
          className={accountLink}
        >
          {t.startOver}
        </Link>
        <a href={whatsAppUrl} className={accountLink}>
          {reset.help}
        </a>
      </div>
    </AccountScreen>
  );
}
