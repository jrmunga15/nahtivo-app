"use client";

import { useActionState } from "react";
import Field from "./Field";
import { notifyMe } from "@/lib/notify-actions";
import { useFocusOnError } from "@/lib/focus-field";
import type { Dictionary } from "@/lib/i18n/dictionaries";

export default function NotifyForm({
  dict,
  on,
}: {
  dict: Dictionary;
  on: "bosque" | "rios" | "crema";
}) {
  const t = dict.home.notify;
  const [state, action, pending] = useActionState(notifyMe, { email: "" });
  useFocusOnError("notify-email", state);
  const messages: Record<string, string> = {
    ...dict.booking.errors,
    tooMany: t.tooMany,
  };

  if (state.done) {
    return (
      <div role="status">
        <p className="font-display text-2xl leading-tight">{t.done}</p>
        <p className="mt-2 text-lg break-words">
          {t.doneBody.replace("{email}", state.email)}
        </p>
      </div>
    );
  }

  return (
    <form
      action={action}
      noValidate
      className="grid gap-3 sm:grid-cols-[1fr_auto]"
    >
      <Field
        key={state.email}
        id="notify-email"
        name="email"
        label={dict.booking.emailLabel}
        type="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        maxLength={254}
        defaultValue={state.email}
        onDark={on !== "crema"}
        error={state.error && (messages[state.error] ?? messages.generic)}
      />
      <button
        disabled={pending}
        className={`min-h-14 rounded-xl px-6 font-display text-xl disabled:opacity-60 sm:mt-[34px] sm:min-h-12 sm:self-start ${
          on === "bosque"
            ? "bg-sol text-bosque hover:bg-white"
            : on === "rios"
              ? "bg-bosque text-white hover:bg-white hover:text-bosque"
              : "bg-verde text-white hover:bg-bosque"
        }`}
      >
        {pending ? t.submitting : t.submit}
      </button>
    </form>
  );
}
