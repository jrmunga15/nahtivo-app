"use client";

import { useEffect, useRef } from "react";

// Title on orange, form next to it on a white card. On phones the form sits
// on cream under the title, without a card, so the fields are wider.
export default function AccountScreen({
  title,
  body,
  focusTitle = false,
  children,
}: {
  title: string;
  body: React.ReactNode;
  // When this screen takes the place of another one without a page load.
  focusTitle?: boolean;
  children?: React.ReactNode;
}) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!focusTitle) return;
    titleRef.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [focusTitle, title]);

  return (
    <section className="flex-1 bg-crema md:bg-sol md:py-20">
      <div className="mx-auto w-full max-w-[1160px] md:grid md:grid-cols-[1fr_370px] md:items-start md:gap-10 md:px-8 lg:grid-cols-[1fr_500px] lg:gap-16">
        <div className="bg-sol px-5 pt-8 pb-7 sm:px-8 md:px-0 md:pt-5 md:pb-0">
          <h1
            ref={titleRef}
            tabIndex={-1}
            className="font-display text-[clamp(2.2rem,5vw,3.75rem)] leading-[1.05] text-balance focus:outline-none"
          >
            {title}
          </h1>
          <div className="mt-4 max-w-lg text-xl wrap-anywhere">{body}</div>
        </div>
        {children && (
          <div className="px-5 pt-7 pb-14 sm:px-8 md:rounded-2xl md:border-4 md:border-bosque md:bg-white md:p-7">
            {children}
          </div>
        )}
      </div>
    </section>
  );
}

export const accountLink =
  "inline-flex min-h-11 items-center text-lg font-bold underline underline-offset-4";
export const accountButton =
  "mt-6 min-h-14 w-full rounded-xl bg-verde px-3 font-display text-xl text-white hover:bg-bosque disabled:opacity-60";
