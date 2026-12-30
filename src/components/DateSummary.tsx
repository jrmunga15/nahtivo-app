import type { Dictionary } from "@/lib/i18n/dictionaries";
import { spotsText } from "@/lib/spots";

export type BookableDate = {
  id: string;
  day: string;
  time: string;
  spotsLeft: number;
  cancelRule: string;
};

export default function DateSummary({
  date,
  dict,
}: {
  date: BookableDate;
  dict: Dictionary;
}) {
  return (
    <span className="flex w-full flex-wrap items-center justify-between gap-x-3">
      <span>
        <span className="block font-bold text-bosque first-letter:uppercase">
          {date.day}
        </span>
        <span className="block text-bosque/70">{date.time}</span>
      </span>
      <span
        className={`shrink-0 text-sm font-bold ${
          date.spotsLeft === 0 ? "text-bosque/70" : "text-verde"
        }`}
      >
        {spotsText(date.spotsLeft, dict)}
      </span>
    </span>
  );
}
