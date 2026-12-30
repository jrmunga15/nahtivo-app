"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import DateSummary, { type BookableDate } from "./DateSummary";
import Ticket from "./Ticket";
import { spotsText } from "@/lib/spots";
import { formatUSD, totalUSD } from "@/lib/money";
import type { Experience } from "@/lib/catalog";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";

type FieldErrors = Partial<
  Record<"date" | "people" | "fullName" | "email" | "phone", string>
>;

type Account = {
  email: string;
  fullName: string;
  phone: string;
};

const phonePattern = /^[0-9+()\s-]{7,}$/;

const DATES_SHOWN = 5;

export default function BookingForm({
  experience,
  locale,
  dict,
  dates,
  account,
}: {
  experience: Experience;
  locale: Locale;
  dict: Dictionary;
  dates: BookableDate[];
  account: Account;
}) {
  const t = dict.booking;
  const router = useRouter();

  const [departureId, setDepartureId] = useState("");
  const [showAll, setShowAll] = useState(false);
  // Looked up on every render, so it follows the dates after a refresh.
  const date = dates.find((d) => d.id === departureId && d.spotsLeft > 0);
  const maxPeople = date?.spotsLeft ?? experience.groupSizeMax;

  const [people, setPeople] = useState(1);
  const [fullName, setFullName] = useState(account.fullName);
  const [phone, setPhone] = useState(account.phone);
  const [notes, setNotes] = useState("");

  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [genericError, setGenericError] = useState<string | null>(null);

  const errorMessage = (key: keyof FieldErrors) => {
    const code = errors[key];
    if (!code) return null;
    const message = t.errors[code as keyof typeof t.errors] ?? t.errors.generic;
    return message.replace("{spots}", spotsText(maxPeople, dict));
  };

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};

    if (!date) next.date = "chooseDate";
    if (!Number.isInteger(people) || people < 1) next.people = "minPeople";
    else if (people > maxPeople) next.people = "maxPeople";
    if (fullName.trim().length === 0) next.fullName = "required";
    if (!phonePattern.test(phone)) next.phone = "invalidPhone";

    return next;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setGenericError(null);

    const validation = validate();
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          experienceSlug: experience.slug,
          locale,
          departureId,
          people,
          fullName,
          phone,
          notes,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.ok) {
        setErrors(data.errors ?? {});
        if (!data.errors || Object.keys(data.errors).length === 0) {
          setGenericError(
            data.error === "payment_unavailable"
              ? t.errors.paymentUnavailable
              : res.status === 409
                ? t.errors.spotsGone
                : t.errors.generic,
          );
        }
        // Someone else got there first: show the places that are left now.
        if (res.status === 409) router.refresh();
        setSubmitting(false);
        return;
      }

      // Keep the button disabled while the browser leaves for Wompi.
      window.location.assign(data.paymentUrl);
    } catch {
      setGenericError(t.errors.generic);
      setSubmitting(false);
    }
  };

  const inputClass =
    "min-h-12 w-full rounded-lg border-2 border-bosque/35 bg-white px-3 py-2 text-lg text-bosque focus:border-verde focus:outline-none focus:ring-2 focus:ring-verde";
  const labelClass = "mb-1.5 block font-bold";
  const errorClass = "mt-1.5 font-bold text-red-700";

  const stub = (
    <>
      <div className="flex items-center justify-between gap-4">
        <span className="text-lg font-bold">{t.totalLabel}</span>
        <span className="font-display text-4xl">
          {formatUSD(totalUSD(experience.priceUSD, Math.max(people || 0, 0)))}
        </span>
      </div>
      {genericError && (
        <p role="alert" className={errorClass}>
          {genericError}
        </p>
      )}
      <button
        type="submit"
        disabled={submitting}
        className="mt-5 min-h-14 w-full rounded-xl bg-verde px-6 font-display text-xl text-white hover:bg-bosque disabled:opacity-60"
      >
        {submitting ? t.submitting : t.submit}
      </button>
      <p className="mt-4 font-bold">
        {date?.cancelRule ?? dict.cancelRule.general}
      </p>
      <p className="mt-2">{t.payNote}</p>
    </>
  );

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Ticket stub={stub}>
        <p className="font-display text-2xl">{t.title}</p>

        <fieldset className="mt-5">
          <legend className={labelClass}>{t.dateLabel}</legend>
          <div className="space-y-2">
            {dates.slice(0, showAll ? undefined : DATES_SHOWN).map((option) => (
              <label
                key={option.id}
                className={`flex items-center gap-3 rounded-lg border-2 px-3 py-3 text-lg has-focus-visible:ring-2 has-focus-visible:ring-verde ${
                  option.id === date?.id
                    ? "border-verde bg-verde/10"
                    : "border-bosque/35"
                } ${option.spotsLeft === 0 ? "opacity-60" : "cursor-pointer hover:border-verde"}`}
              >
                <input
                  type="radio"
                  name="departure"
                  value={option.id}
                  checked={option.id === date?.id}
                  disabled={option.spotsLeft === 0}
                  onChange={() => setDepartureId(option.id)}
                  className="h-5 w-5 shrink-0 accent-verde"
                />
                <DateSummary date={option} dict={dict} />
              </label>
            ))}
          </div>
          {dates.length > DATES_SHOWN && !showAll && (
            <button
              type="button"
              onClick={() => setShowAll(true)}
              className="mt-1 min-h-11 font-bold text-verde underline underline-offset-4 hover:text-bosque"
            >
              {t.showAllDates.replace("{count}", String(dates.length))}
            </button>
          )}
          {errorMessage("date") && (
            <p className={errorClass}>{errorMessage("date")}</p>
          )}
        </fieldset>

        <div className="mt-4">
          <div>
            <label className={labelClass} htmlFor="booking-people">
              {t.peopleLabel}
            </label>
            <input
              id="booking-people"
              type="number"
              min={1}
              max={maxPeople}
              value={people}
              onChange={(e) => setPeople(Number(e.target.value))}
              className={inputClass}
            />
            {errorMessage("people") && (
              <p className={errorClass}>{errorMessage("people")}</p>
            )}
          </div>
        </div>

        <div className="mt-4">
          <label className={labelClass} htmlFor="booking-name">
            {t.fullNameLabel}
          </label>
          <input
            id="booking-name"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className={inputClass}
          />
          {errorMessage("fullName") && (
            <p className={errorClass}>{errorMessage("fullName")}</p>
          )}
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="booking-email">
              {t.emailLabel}
            </label>
            <p
              id="booking-email"
              className="flex min-h-12 items-center rounded-lg bg-crema px-3 py-2 text-lg break-all"
            >
              {account.email}
            </p>
          </div>

          <div>
            <label className={labelClass} htmlFor="booking-phone">
              {t.phoneLabel}
            </label>
            <input
              id="booking-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={inputClass}
            />
            {errorMessage("phone") && (
              <p className={errorClass}>{errorMessage("phone")}</p>
            )}
          </div>
        </div>

        <div className="mt-4">
          <label className={labelClass} htmlFor="booking-notes">
            {t.notesLabel}
          </label>
          <textarea
            id="booking-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t.notesPlaceholder}
            rows={3}
            className={inputClass}
          />
        </div>
      </Ticket>
    </form>
  );
}
