"use client";

import { useActionState, useState } from "react";
import {
  addDepartures,
  type DepartureFormState,
} from "@/app/admin/departure-actions";

const monthNames = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];
const weekdays = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"];

const inputClass =
  "w-full rounded-lg border border-bosque/20 bg-white px-3 py-2.5 text-base text-bosque focus:border-verde focus:ring-1 focus:ring-verde focus:outline-none";

export default function AddDeparturesForm({
  experienceId,
  today,
  defaultCapacity,
  busyDays,
}: {
  experienceId: string;
  today: string;
  defaultCapacity: number | null;
  // Days when this guide already leads something, here or elsewhere.
  busyDays: string[];
}) {
  const [monthOffset, setMonthOffset] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [time, setTime] = useState("");
  const [capacity, setCapacity] = useState(String(defaultCapacity ?? ""));
  const [state, submit, pending] = useActionState(
    async (previous: DepartureFormState, formData: FormData) => {
      const next = await addDepartures(previous, formData);
      if (next.saved) setSelected([]);
      return next;
    },
    {},
  );

  const [year, month] = today.split("-").map(Number);
  const first = new Date(Date.UTC(year, month - 1 + monthOffset, 1));
  const shownYear = first.getUTCFullYear();
  const shownMonth = first.getUTCMonth();
  const daysInMonth = new Date(
    Date.UTC(shownYear, shownMonth + 1, 0),
  ).getUTCDate();
  const blanks = (first.getUTCDay() + 6) % 7;
  const dayId = (day: number) =>
    new Date(Date.UTC(shownYear, shownMonth, day)).toISOString().slice(0, 10);

  const toggle = (day: string) =>
    setSelected((days) =>
      days.includes(day) ? days.filter((d) => d !== day) : [...days, day],
    );

  const arrow =
    "h-11 w-11 rounded-full border border-bosque/20 text-lg text-bosque hover:bg-bosque/5 disabled:opacity-30";

  return (
    <form
      action={submit}
      className="rounded-2xl border border-bosque/10 bg-white p-5 sm:p-6"
    >
      <h2 className="font-heading text-lg font-bold text-bosque">
        Agregar fechas
      </h2>
      <p className="mt-1 text-sm text-bosque/60">
        Tocá todos los días que el guía puede, de una vez.
      </p>

      <input type="hidden" name="experience_id" value={experienceId} />
      {selected.map((day) => (
        <input key={day} type="hidden" name="days" value={day} />
      ))}

      <div className="mt-4 flex items-center justify-between">
        <button
          type="button"
          aria-label="Mes anterior"
          disabled={monthOffset === 0}
          onClick={() => setMonthOffset(monthOffset - 1)}
          className={arrow}
        >
          ‹
        </button>
        <p aria-live="polite" className="font-semibold text-bosque">
          {monthNames[shownMonth]} {shownYear}
        </p>
        <button
          type="button"
          aria-label="Mes siguiente"
          disabled={monthOffset === 12}
          onClick={() => setMonthOffset(monthOffset + 1)}
          className={arrow}
        >
          ›
        </button>
      </div>

      <div className="mt-3 grid grid-cols-7 gap-1 text-center">
        {weekdays.map((name) => (
          <span key={name} className="py-1 text-xs font-bold text-bosque/50">
            {name}
          </span>
        ))}
        {Array.from({ length: blanks }, (_, i) => (
          <span key={`blank-${i}`} />
        ))}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const day = dayId(i + 1);
          const isSelected = selected.includes(day);
          const isBusy = busyDays.includes(day);
          return (
            <button
              key={day}
              type="button"
              disabled={day <= today}
              aria-pressed={isSelected}
              aria-label={`${i + 1} de ${monthNames[shownMonth].toLowerCase()}${isBusy ? ", el guía ya tiene una salida" : ""}`}
              onClick={() => toggle(day)}
              className={`relative h-11 rounded-lg text-base font-medium disabled:text-bosque/25 ${
                isSelected
                  ? "bg-verde text-white"
                  : "text-bosque enabled:hover:bg-verde/10"
              }`}
            >
              {i + 1}
              {isBusy && (
                <span
                  aria-hidden
                  className="absolute bottom-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-acento"
                />
              )}
            </button>
          );
        })}
      </div>
      {busyDays.length > 0 && (
        <p className="mt-2 flex items-center gap-2 text-xs text-bosque/60">
          <span
            aria-hidden
            className="h-1.5 w-1.5 shrink-0 rounded-full bg-acento"
          />
          Ese día el guía ya tiene una salida
        </p>
      )}

      <div className="mt-5 grid grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="start_time"
            className="mb-1 block text-sm font-semibold text-bosque"
          >
            Hora de salida
          </label>
          <input
            id="start_time"
            name="start_time"
            type="time"
            required
            value={time}
            onChange={(event) => setTime(event.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label
            htmlFor="capacity"
            className="mb-1 block text-sm font-semibold text-bosque"
          >
            Lugares
          </label>
          <input
            id="capacity"
            name="capacity"
            type="text"
            inputMode="numeric"
            required
            value={capacity}
            onChange={(event) => setCapacity(event.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      {state.error && !pending && (
        <p role="alert" className="mt-4 text-sm font-medium text-red-600">
          {state.error}
        </p>
      )}
      {state.saved && !pending && selected.length === 0 && (
        <p role="status" className="mt-4 text-sm font-semibold text-verde">
          {state.saved}
        </p>
      )}

      <button
        disabled={pending || selected.length === 0}
        className="mt-4 w-full rounded-full bg-verde px-6 py-3 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
      >
        {pending
          ? "Guardando..."
          : selected.length === 0
            ? "Elegí al menos un día"
            : selected.length === 1
              ? "Agregar 1 fecha"
              : `Agregar ${selected.length} fechas`}
      </button>
    </form>
  );
}
