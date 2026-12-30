"use client";

import { createContext, useContext } from "react";
import Link from "next/link";
import { displayFont } from "@/lib/displayFont";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import HeaderBar from "./HeaderBar";
import Stripe from "./Stripe";

type ErrorContent = {
  locale: Locale;
  home: string;
  nav: Dictionary["nav"];
  text: Dictionary["errorPage"];
  accountText: Dictionary["account"]["error"];
  helpUrl: string;
};

// error.tsx runs in the browser, where the dictionaries aren't. The layout
// hands over the few texts it needs before anything can go wrong.
const Content = createContext<ErrorContent | null>(null);
export const ErrorContentProvider = Content.Provider;

export default function ErrorScreen({
  retry,
  account = false,
}: {
  retry: () => void;
  // On the account page, where the worry is whether the bookings are safe.
  account?: boolean;
}) {
  const content = useContext(Content);
  if (!content) return null;
  const { locale, home, nav, text: t, accountText, helpUrl } = content;
  const button =
    "inline-flex min-h-14 items-center justify-center rounded-xl px-7 font-display text-xl";

  return (
    <div
      className={`${displayFont.variable} flex min-h-full flex-1 flex-col text-bosque`}
    >
      <HeaderBar locale={locale} nav={nav} home={home} />
      <Stripe />
      <main className="flex-1 bg-sol py-14 md:py-20">
        <div
          role="alert"
          className="mx-auto w-full max-w-[1160px] px-5 sm:px-8"
        >
          <h1 className="font-display text-[clamp(2.7rem,8.4vw,6rem)] leading-[1.02] text-balance">
            {account ? accountText.title : t.title}
          </h1>
          <p className="mt-6 max-w-xl text-xl">
            {account ? accountText.body : t.body}
          </p>
          <p className="mt-3 max-w-xl text-xl">
            {account ? (
              accountText.leaving
            ) : (
              <>
                <strong>{t.payingQuestion}</strong> {t.payingBody}
              </>
            )}
          </p>
          <div className="mt-8 flex flex-wrap gap-3.5">
            <button
              type="button"
              onClick={retry}
              className={`${button} bg-bosque text-white hover:bg-verde`}
            >
              {t.retry}
            </button>
            <Link
              href={`/${locale}/reserva`}
              className={`${button} border-4 border-bosque bg-white hover:bg-crema`}
            >
              {t.account}
            </Link>
          </div>
          <a
            href={helpUrl}
            className="mt-4 inline-flex min-h-11 items-center text-lg font-bold underline underline-offset-4"
          >
            {t.help}
          </a>
        </div>
      </main>
    </div>
  );
}
