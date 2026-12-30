"use client";

import { useState } from "react";
import Field from "@/components/Field";
import type { Dictionary } from "@/lib/i18n/dictionaries";

// Seeing the password beats typing it twice, above all on a phone.
export default function PasswordField({
  dict,
  ...field
}: { dict: Dictionary } & React.ComponentProps<typeof Field>) {
  const t = dict.account.password;
  const [visible, setVisible] = useState(false);

  return (
    <Field
      {...field}
      type={visible ? "text" : "password"}
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      trailing={
        <button
          type="button"
          aria-label={visible ? t.hideLabel : t.showLabel}
          aria-controls={field.id}
          onClick={() => setVisible(!visible)}
          className="absolute inset-y-0 right-0 min-h-12 px-4 text-[17px] font-bold text-bosque underline underline-offset-4"
        >
          {visible ? t.hide : t.show}
        </button>
      }
    />
  );
}
