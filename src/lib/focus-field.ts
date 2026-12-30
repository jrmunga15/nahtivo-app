import { useEffect } from "react";

// Moves to a field with an error. Waits until React has drawn the message, so
// screen readers read it out with the field.
export function focusField(id: string) {
  requestAnimationFrame(() => {
    const field = document.getElementById(id);
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: "center" });
  });
}

// Takes the person back to the field after every failed try, also when they
// send the same text twice. `state` is what useActionState returns.
export function useFocusOnError(id: string, state: { error?: string }) {
  useEffect(() => {
    if (state.error) document.getElementById(id)?.focus();
  }, [id, state]);
}
