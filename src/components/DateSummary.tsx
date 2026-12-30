import type { Dictionary } from "@/lib/i18n/dictionaries";

export type BookableDate = {
  id: string;
  day: string;
  time: string;
  spotsLeft: number;
};

export default function DateSummary({
  date,
  dict,
}: {
  date: BookableDate;
  dict: Dictionary;
}) {
  const t = dict.booking;
  return (
    <span className="flex w-full items-center justify-between gap-3">
      <span>
        <span className="block font-semibold text-bosque first-letter:uppercase">
          {date.day}
        </span>
        <span className="block text-bosque/60">{date.time}</span>
      </span>
      <span
        className={`shrink-0 text-xs font-semibold ${
          date.spotsLeft === 0 ? "text-bosque/60" : "text-verde"
        }`}
      >
        {date.spotsLeft === 0
          ? t.soldOut
          : date.spotsLeft === 1
            ? t.oneSpotLeft
            : t.spotsLeft.replace("{count}", String(date.spotsLeft))}
      </span>
    </span>
  );
}
