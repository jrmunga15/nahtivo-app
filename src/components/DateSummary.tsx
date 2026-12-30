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
    <span className="flex w-full flex-col sm:flex-row sm:items-center sm:justify-between sm:gap-x-3">
      <span>
        <span className="block font-bold text-bosque first-letter:uppercase">
          {date.day}
        </span>
        <span className="block text-bosque/80">{date.time}</span>
      </span>
      <span
        className={`shrink-0 text-base font-bold ${
          date.spotsLeft === 0 ? "text-bosque/80" : "text-verde"
        }`}
      >
        {spotsText(date.spotsLeft, dict)}
      </span>
    </span>
  );
}
