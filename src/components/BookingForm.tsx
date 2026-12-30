"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import DateSummary, { type BookableDate } from "./DateSummary";
import Field, { FieldError } from "./Field";
import Ticket from "./Ticket";
import { cleanEmail, emailError, isPhone } from "@/lib/contact";
import { spotsText } from "@/lib/spots";
import { formatUSD, totalUSD } from "@/lib/money";
import type { Experience } from "@/lib/catalog";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";

type FieldName = "date" | "people" | "fullName" | "email" | "phone";
type FieldErrors = Partial<Record<FieldName, string>>;

type Account = {
  email: string;
  fullName: string;
  phone: string;
};

// In the order they appear, to send the traveler to the first one that fails.
const fieldIds: Record<FieldName, string> = {
  date: "booking-date",
  people: "booking-more",
  fullName: "booking-name",
  email: "booking-email",
  phone: "booking-phone",
};

const DATES_SHOWN = 5;

export default function BookingForm({
  experience,
  locale,
  dict,
  dates,
  account,
  loginHref,
}: {
  experience: Pick<Experience, "slug" | "priceUSD" | "groupSizeMax">;
  locale: Locale;
  dict: Dictionary;
  dates: BookableDate[];
  account: Account | null;
  loginHref: string;
}) {
  const t = dict.booking;
  const router = useRouter();

  const [departureId, setDepartureId] = useState("");
  const [showAll, setShowAll] = useState(false);
  // Looked up on every render, so it follows the dates after a refresh.
  const date = dates.find((d) => d.id === departureId && d.spotsLeft > 0);
  const maxPeople = date?.spotsLeft ?? experience.groupSizeMax;

  const [people, setPeople] = useState(1);
  const [fullName, setFullName] = useState(account?.fullName ?? "");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState(account?.phone ?? "");
  const [notes, setNotes] = useState("");

  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [genericError, setGenericError] = useState<string | null>(null);

  const errorMessage = (key: FieldName) => {
    // Choosing a date with fewer places than people shows it right away.
    const code =
      key === "people" && people > maxPeople ? "maxPeople" : errors[key];
    if (!code) return null;
    const message = t.errors[code as keyof typeof t.errors] ?? t.errors.generic;
    return message.replace("{spots}", spotsText(maxPeople, dict));
  };

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    const invalidEmail = account ? null : emailError(cleanEmail(email));

    if (!date) next.date = "chooseDate";
    if (people > maxPeople) next.people = "maxPeople";
    if (fullName.trim().length === 0) next.fullName = "required";
    if (invalidEmail) next.email = invalidEmail;
    if (!isPhone(phone)) next.phone = phone.trim() ? "invalidPhone" : "required";

    return next;
  };

  const showErrors = (next: FieldErrors) => {
    setErrors(next);
    const first = (Object.keys(fieldIds) as FieldName[]).find((k) => next[k]);
    if (!first) return;
    // After React has drawn the message, so it is read out with the field.
    requestAnimationFrame(() => {
      const field = document.getElementById(fieldIds[first]);
      field?.focus({ preventScroll: true });
      field?.scrollIntoView({ block: "center" });
    });
  };

  // An error disappears once its field changes.
  const clear = (key: FieldName) =>
    setErrors((current) => ({ ...current, [key]: undefined }));

  const labels: Record<FieldName, string> = {
    date: t.dateLabel,
    people: t.peopleLabel.replace(/[¿?]/g, ""),
    fullName: t.fullNameLabel,
    email: t.emailLabel,
    phone: t.phoneLabel,
  };
  const toFix = (Object.keys(fieldIds) as FieldName[]).filter((k) => errors[k]);
  const summary =
    genericError ??
    (toFix.length > 0
      ? t.fix.replace(
          "{fields}",
          toFix.map((k) => labels[k].toLowerCase()).join(", "),
        )
      : null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setGenericError(null);

    const validation = validate();
    showErrors(validation);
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
          email,
          phone,
          notes,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.ok) {
        showErrors(data.errors ?? {});
        if (!data.errors || Object.keys(data.errors).length === 0) {
          setGenericError(
            data.error === "payment_unavailable"
              ? t.errors.paymentUnavailable
              : res.status === 409
                ? t.errors.spotsGone
                : res.status === 429
                  ? t.errors.tooManyAttempts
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

  const stepClass =
    "grid h-12 w-12 place-items-center rounded-lg border-2 border-bosque text-2xl font-bold hover:bg-crema disabled:border-bosque/30 disabled:text-bosque/40";

  const stub = (
    <>
      <div className="flex items-center justify-between gap-4">
        <span className="text-lg font-bold">{t.totalLabel}</span>
        <span className="font-display text-4xl">
          {formatUSD(totalUSD(experience.priceUSD, people))}
        </span>
      </div>
      <div role="alert">
        {summary && (
          <p className="mt-3 text-lg font-bold text-red-700">{summary}</p>
        )}
      </div>
      <button
        type="submit"
        disabled={submitting}
        className="mt-5 min-h-14 w-full rounded-xl bg-verde px-6 font-display text-xl text-white hover:bg-bosque disabled:opacity-60"
      >
        {submitting ? t.submitting : t.submit}
      </button>
      <p className="mt-4 text-lg font-bold">
        {date?.cancelRule ?? dict.cancelRule.general}
      </p>
      <p className="mt-2 text-lg">{t.payNote}</p>
    </>
  );

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Ticket stub={stub}>
        <h3 className="font-display text-2xl">{t.title}</h3>

        <fieldset
          className="mt-5"
          aria-describedby={errors.date ? "booking-date-error" : undefined}
        >
          <legend className="mb-1.5 text-lg font-bold">{t.dateLabel}</legend>
          <div className="space-y-2">
            {dates
              .slice(0, showAll ? undefined : DATES_SHOWN)
              .map((option, index) => (
                <label
                  key={option.id}
                  className={`flex items-center gap-3 rounded-lg border-2 px-3 py-2.5 text-lg has-focus-visible:ring-2 has-focus-visible:ring-verde ${
                    option.id === date?.id
                      ? "border-verde bg-verde/10"
                      : errors.date
                        ? "border-red-700"
                        : "border-bosque/65"
                  } ${option.spotsLeft === 0 ? "bg-bosque/5" : "cursor-pointer hover:border-verde"}`}
                >
                  <input
                    id={index === 0 ? "booking-date" : undefined}
                    type="radio"
                    name="departure"
                    value={option.id}
                    checked={option.id === date?.id}
                    disabled={option.spotsLeft === 0}
                    onChange={() => {
                      setDepartureId(option.id);
                      clear("date");
                    }}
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
              className="mt-1 min-h-11 text-lg font-bold text-verde underline underline-offset-4 hover:text-bosque"
            >
              {t.showAllDates.replace("{count}", String(dates.length))}
            </button>
          )}
          {errorMessage("date") && (
            <FieldError id="booking-date-error">
              {errorMessage("date")}
            </FieldError>
          )}
        </fieldset>

        <div
          role="group"
          aria-labelledby="booking-people-label"
          aria-describedby={
            errorMessage("people") ? "booking-people-error" : undefined
          }
          className="mt-5"
        >
          <p id="booking-people-label" className="mb-1.5 text-lg font-bold">
            {t.peopleLabel}
          </p>
          <div className="flex items-center justify-between">
            <button
              type="button"
              aria-label={t.fewer}
              disabled={people <= 1}
              onClick={() => {
                setPeople(people - 1);
                clear("people");
              }}
              className={stepClass}
            >
              −
            </button>
            <output
              id="booking-people"
              aria-live="polite"
              className="text-[22px] font-bold"
            >
              {people === 1
                ? t.onePerson
                : t.peopleCount.replace("{count}", String(people))}
            </output>
            <button
              id="booking-more"
              type="button"
              aria-label={t.more}
              disabled={people >= maxPeople}
              onClick={() => setPeople(people + 1)}
              className={stepClass}
            >
              +
            </button>
          </div>
          {errorMessage("people") && (
            <FieldError id="booking-people-error">
              {errorMessage("people")}
            </FieldError>
          )}
        </div>

        <h4 className="mt-8 font-display text-xl">{t.whoTitle}</h4>
        {!account && (
          <p className="mt-1 text-[17px] text-bosque/80">
            {t.noAccount}{" "}
            <Link
              href={loginHref}
              className="font-bold text-bosque underline underline-offset-4 hover:text-verde"
            >
              {t.haveAccount}
            </Link>{" "}
            {t.haveAccountEnd}
          </p>
        )}

        <div className="mt-4 space-y-5">
          <Field
            id="booking-name"
            label={t.fullNameLabel}
            autoComplete="name"
            maxLength={120}
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              clear("fullName");
            }}
            error={errorMessage("fullName")}
          />
          {account ? (
            <div>
              <p className="mb-1.5 text-lg font-bold">{t.emailLabel}</p>
              <p className="flex min-h-12 items-center rounded-lg bg-crema px-3 py-2 text-lg break-all">
                {account.email}
              </p>
            </div>
          ) : (
            <Field
              id="booking-email"
              label={t.emailLabel}
              hint={t.emailHint}
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={254}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                clear("email");
              }}
              error={errorMessage("email")}
            />
          )}
          <Field
            id="booking-phone"
            label={t.phoneLabel}
            hint={t.phoneHint}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={30}
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              clear("phone");
            }}
            error={errorMessage("phone")}
          />
          <Field
            id="booking-notes"
            label={t.notesLabel}
            multiline
            rows={2}
            maxLength={1000}
            placeholder={t.notesPlaceholder}
            value={notes}
            onChange={(e) =>
              setNotes(e.target.value)
            }
          />
        </div>
      </Ticket>
    </form>
  );
}
