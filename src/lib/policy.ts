import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { formatDay, formatMoment, formatTime, startsAt } from "@/lib/dates";
import { formatUSD } from "@/lib/money";

// Both rules (Jose, 2026-12-30) are copied onto every reservation when it is
// made, so changing them here only affects new ones. The 48 hours are also
// written out in the terms page, in both dictionaries.
export const COMMISSION_RATE = 0.15;
export const FREE_CANCEL_HOURS = 48;

export const commissionUSD = (totalUSD: number) =>
  Math.round(totalUSD * COMMISSION_RATE * 100) / 100;

export const freeCancelUntil = (day: string, time: string) =>
  new Date(startsAt(day, time).getTime() - FREE_CANCEL_HOURS * 3_600_000);

export function cancelRuleText(until: Date, locale: Locale, dict: Dictionary) {
  return until > new Date()
    ? dict.cancelRule.freeUntil.replace("{when}", formatMoment(until, locale))
    : dict.cancelRule.noRefund;
}

type RefundFields = {
  total_usd: number;
  free_cancel_until: string | null;
};

export const travelerRefundUSD = (r: RefundFields) =>
  r.free_cancel_until && new Date(r.free_cancel_until) > new Date()
    ? Number(r.total_usd)
    : 0;

// A late cancellation is not refunded, so the guide still earns their part.
export function guideShareUSD(r: {
  total_usd: number;
  commission_usd: number | null;
  refund_usd: number | null;
}) {
  if (Number(r.refund_usd) > 0) return 0;
  return (
    Math.round((Number(r.total_usd) - Number(r.commission_usd ?? 0)) * 100) /
    100
  );
}

export const formatWhen = (day: string, time: string | null, locale: Locale) =>
  time
    ? `${formatDay(day, locale)}, ${formatTime(time, locale)}`
    : formatDay(day, locale);

export const money = (amount: number | string) => formatUSD(Number(amount));
