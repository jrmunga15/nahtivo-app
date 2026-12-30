import type { Dictionary } from "./i18n/dictionaries";

export function spotsText(spotsLeft: number, dict: Dictionary) {
  const t = dict.booking;
  if (spotsLeft === 0) return t.soldOut;
  if (spotsLeft === 1) return t.oneSpotLeft;
  return t.spotsLeft.replace("{count}", String(spotsLeft));
}
