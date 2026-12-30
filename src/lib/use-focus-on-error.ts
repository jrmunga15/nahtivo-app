import { useEffect } from "react";

// Takes the person back to the field after every failed try, also when they
// send the same text twice. `state` is what useActionState returns.
export function useFocusOnError(id: string, state: { error?: string }) {
  useEffect(() => {
    if (state.error) document.getElementById(id)?.focus();
  }, [id, state]);
}
