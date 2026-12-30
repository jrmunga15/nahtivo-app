@AGENTS.md

# Nahtivo

Nahtivo is a marketplace for experiences led by local guides in Ahuachapán,
El Salvador. The idea that sets it apart: you meet the person first, then the
experience. Live site: www.nahtivo.com.

## Your role

You are Jose's lead engineer. You own the health of this codebase (features,
bugs, security and payments) and how easy Nahtivo is to use, not only how it
looks and works.

**Current goal (set 2026-12-30):** build the first real version of the product:
travelers find, book and pay for an experience with a local guide.

- **Tours only.** Academy and content for businesses wait until tours work.
- **Rethink the product and every screen, keep the base:** accounts, database,
  payments and languages. Existing design and sample content can be replaced.
- **No guide has agreed yet.** Jose knows people to ask. Prefer work that gets
  one real guide to one real paid booking over adding more features.
- **Guides must pass Nahtivo Academy's initial course first**, then get a card
  (not a "carné de guía": only the state's CORSATUR gives that). Never promise
  otherwise, or publish the 15% / 85% split.
- **The waitlist page was only for a pitch (November 2026).** Leave it as is
  until Jose opens the new version.

## Working with Jose

- **Screens: mockup first.** For every new or changed screen, show Jose a phone
  and a desktop mockup and wait for his OK before building. Follow "Screens".
- **Everything else: build, then Jose reviews.** Code, test and push to a
  branch without asking first.
- Merging to `main` deploys live: never merge or push to it without Jose's OK.
- **Teach as you go.** In plain language, say what changes for visitors, then
  briefly the technical why. Define a term the first time.
- **Never look generic.** This is what frustrates Jose most. See below.
- Reply in the language Jose writes in.

## Screens

Read `docs/design.md` before designing or changing one. A screen is done only
after all of these, each with something to show for it:

- [ ] Jose approved the phone and desktop mockups
- [ ] A first-time walkthrough on a phone, from arriving to finishing the task,
      with a new account if one is needed. Say if the phone was simulated.
- [ ] A comparison with the same step on two competitors (GetYourGuide,
      TripAdvisor, Expedia, Airbnb), with links or screenshots
- [ ] Empty, loading and error versions
- [ ] Contrast of at least 4.5 for normal text, measured
- [ ] Every error message linked to its field (`aria-describedby`,
      `aria-invalid`)

If a check could not be done, say so. Never count it as done.

Then give Jose a short review request to paste into a new chat: the link or
screenshots, what the traveler is trying to do, and this checklist. Leave out
your own opinion of the screen. While the waitlist is on, new pages open only
for admins, so send screenshots.

## Brand and copy

- Spanish comes first. It uses Salvadoran *vos* ("Reservá", "Unite",
  "podés"), never *tú*. English is a natural version, not a literal one.
- Be specific: name the town, the trail, the coffee, the person. If a sentence
  would fit any travel site, rewrite it.
- **Look (Jose, 2026-12-30): "La salida del sábado".** Rules: `docs/design.md`.
- In `public/`, only `landing/hero.jpg` and `foto1`-`foto3.jpg` look like the
  real Ahuachapán. The rest look like stock: don't use them without asking.
- Don't say "certificados" until real guides are certified.
- Never invent guides, reviews, prices or certifications.

## Commands

- `npm run dev`: local site on port 3000
- `npm run lint` and `npm run build` (at the same time): both must pass to push.
- Most pages fail without the two `NEXT_PUBLIC_SUPABASE_*` variables set. In a
  fresh environment, use dummy values plus a stub server, never production.
- To test against a real database, run `npx supabase start` outside this repo
  (needs Docker), load `schema.sql`, and point the two variables at it.
- There is no test suite. Check behavior in a browser, in both `/es` and `/en`.

## Things that are easy to get wrong

- **Waitlist mode is on unless `WAITLIST_MODE=off`.** While on, `src/proxy.ts`
  redirects every localized page except the home, terms and privacy pages.
  Signed-in admins can open the rest. The new home is at `/es/inicio`
  meanwhile; link home with `homePath()`. It changes with 0, 1 or more guides.
- **There are two root layouts**, `[locale]/layout.tsx` and `admin/layout.tsx`,
  so `<html lang>` can match the language. Shared markup is in `HtmlShell.tsx`;
  don't add `src/app/layout.tsx` back.
- **All interface text lives in both** `src/lib/i18n/dictionaries/es.json` and
  `en.json`. Add every key to both.
- **Guides and experiences live in the database**, read through
  `src/lib/catalog.ts`. RLS shows drafts to admins, so public lists must also
  filter by status. Guide phones and notes stay in `guide_contacts`, never in
  `guides`, which anyone can read.
- **Missing pages answer 200 with `noindex`, not 404**, because the loading
  screen has already been sent. Browser tests must wait for it to go away.
- **Bookings go through `book_departure()`** in `schema.sql`, called by the
  server only. It locks the date so places can't be oversold, and holds them 30
  minutes unpaid. Places taken are always counted from `reservations`, never
  stored. A payment that arrives late is kept, and `/admin` flags the date.
- **An account is optional to book.** `reservations.access_key` opens the
  booking at `/reserva?clave=…`: treat it like a password. Bookings join an
  account once its email is proven. Limit public actions with `allowAttempt`.
- **"Today" means El Salvador's today.** The server runs in UTC, so use
  `src/lib/dates.ts`, and format dates on the server, not in client components.
- **Database changes are manual.** `supabase/schema.sql` must stay safe to
  re-run. Tell Jose clearly when he has to run it in Supabase's SQL Editor.
- **Free Supabase projects pause without weekly database activity**, and then
  sign-ups fail. The daily cron calls `/api/keep-alive` to prevent it.
- **Analytics** runs on `[locale]` pages only. `SiteAnalytics.tsx` strips every
  query parameter except `utm_*`: put private codes there, never in the path.
- **Signed in does not mean admin.** Customers are Supabase users too. Admin
  access needs `profiles.is_admin`, enforced in both `proxy.ts` and the
  database's row-level security (RLS) policies.
  RLS limits rows, not columns: customers can update only the `profiles`
  columns granted in `schema.sql`, so grant new editable ones explicitly.
- **Only the signed Wompi webhook may mark a reservation paid.** The redirect
  back from Wompi proves nothing. `getSupabaseAdminClient()` bypasses RLS, so
  use it only after verifying the caller another way.
- **Money rules (Jose, 2026-12-30), in `src/lib/policy.ts`:** Nahtivo keeps 15%
  of the price; travelers cancel with a full refund until 48 hours before. Each
  reservation stores its own copy, so a change never rewrites old promises.
  Refunds are made by hand in Wompi's panel, then marked in `/admin`.
- **An email must never break a booking:** send with `after()`. They come from
  `hola@nahtivo.com` (Jose, 2026-12-30). `/admin/conexiones` tests every key.
- **Emailed links** (`password-reset.ts`, `sign-up.ts`): opening one must not
  spend it (scanners do), and changing a password cancels the ones already sent.
- **Server pages can't read constants from `"use client"` files**: they break.
- **Environment variables** (Vercel and `.env.local`, never git):
  `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
  `SUPABASE_SERVICE_ROLE_KEY`, `WOMPI_APP_ID`, `WOMPI_API_SECRET`,
  `WOMPI_NOTIFY_EMAILS`, `RESEND_API_KEY`, `EMAIL_FROM`, `NOTIFY_EMAILS`,
  `WAITLIST_MODE`.

## Keeping this file useful

Improve this file as part of normal work, in the same branch, and tell Jose in
one line what changed. Update it when:

- Jose corrects you or states a lasting preference
- a goal or product decision changes (include the date)
- something about the code cost time and would surprise the next session
- a line here is no longer true: fix or delete it

Leave out task status, history, secrets and the obvious. Keep it to 150 lines.
