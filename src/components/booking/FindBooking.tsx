"use client";

import { useActionState } from "react";
import Field from "@/components/Field";
import { findBookings } from "@/lib/booking-actions";
import { useFocusOnError } from "@/lib/use-focus-on-error";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";

export default function FindBooking({
  locale,
  dict,
  badLink,
}: {
  locale: Locale;
  dict: Dictionary;
  badLink: boolean;
}) {
  const t = dict.reservation.find;
  const [state, action, pending] = useActionState(findBookings, { email: "" });
  useFocusOnError("find-email", state);
  const messages: Record<string, string> = { ...dict.booking.errors, ...t.errors };
  const title =
    "font-display text-[clamp(2.2rem,5vw,3.5rem)] leading-[1.05] text-balance";

  if (state.sent) {
    return (
      <div role="status">
        <h1 className={title}>{t.sentTitle}</h1>
        <p className="mt-4 max-w-xl text-xl">
          {t.sent.replace("{email}", state.email)}
        </p>
        <a
          href={`/${locale}/reserva`}
          className="mt-4 inline-flex min-h-11 items-center text-lg font-bold underline underline-offset-4"
        >
          {t.tryOther}
        </a>
      </div>
    );
  }

  return (
    <>
      <h1 className={title}>{t.title}</h1>
      {badLink && <p className="mt-4 max-w-xl text-xl font-bold">{t.badLink}</p>}
      <p className="mt-4 max-w-xl text-xl">{t.body}</p>
      <form action={action} noValidate className="mt-7 max-w-lg">
        <input type="hidden" name="locale" value={locale} />
        <Field
          key={state.email}
          id="find-email"
          name="email"
          label={dict.booking.emailLabel}
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          defaultValue={state.email}
          error={state.error && (messages[state.error] ?? messages.generic)}
        />
        <button
          disabled={pending}
          className="mt-5 min-h-14 w-full rounded-xl bg-verde px-6 font-display text-xl text-white hover:bg-bosque disabled:opacity-60"
        >
          {pending ? t.submitting : t.submit}
        </button>
      </form>
    </>
  );
}
