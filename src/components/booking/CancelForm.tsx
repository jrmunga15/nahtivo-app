"use client";

import Link from "next/link";
import { useActionState } from "react";
import Field from "@/components/Field";
import { cancelPrivateBooking } from "@/lib/booking-actions";
import { useFocusOnError } from "@/lib/use-focus-on-error";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";

export default function CancelForm({
  locale,
  accessKey,
  refund,
  backHref,
  t,
}: {
  locale: Locale;
  accessKey: string;
  refund: number;
  backHref: string;
  t: Dictionary["reservation"]["cancel"];
}) {
  const [state, action, pending] = useActionState(cancelPrivateBooking, {
    email: "",
  });
  useFocusOnError("cancel-email", state);
  const button =
    "flex min-h-14 w-full items-center justify-center rounded-xl px-6 font-display text-xl";

  return (
    <form action={action} noValidate className="mt-7 max-w-lg">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="clave" value={accessKey} />
      <input type="hidden" name="refund" value={refund} />
      <Field
        key={state.email}
        id="cancel-email"
        name="email"
        label={t.emailLabel}
        hint={t.emailHint}
        type="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        defaultValue={state.email}
        error={state.error && t.errors[state.error]}
      />
      <div className="mt-6 grid gap-3">
        <button
          disabled={pending}
          className={`${button} bg-red-700 text-white hover:bg-red-800 disabled:opacity-60`}
        >
          {pending ? t.submitting : t.submit}
        </button>
        <Link
          href={backHref}
          className={`${button} border-4 border-bosque bg-white hover:bg-crema`}
        >
          {t.keep}
        </Link>
      </div>
    </form>
  );
}
