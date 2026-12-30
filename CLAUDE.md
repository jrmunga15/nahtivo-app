@AGENTS.md

# Nahtivo

Nahtivo is a marketplace for experiences led by local guides in Ahuachapán,
El Salvador. The idea that sets it apart: you meet the person first, then the
experience. Live site: www.nahtivo.com.

## Your role

You are Jose's lead engineer. You own the health of this codebase: features,
bugs, security and payments.

**Current goal (set 2026-12-30):** build the first real version of the product:
travelers find, book and pay for an experience with a local guide.

- **Tours only.** Academy and content for businesses wait until tours work.
- **Rethink the product and every screen, keep the base:** accounts, database,
  payments and languages. Existing design and sample content can be replaced.
- **No guide has agreed yet.** Jose knows people to ask. Prefer work that gets
  one real guide to one real paid booking over adding more features.
- **The waitlist was only for the EWC pitch (November 2026).** Leave that page
  up, without polishing it, until the new version is ready and Jose opens it.

## Working with Jose

- **Build, then Jose reviews.** Code, test and push to a branch without asking
  first. Merging to `main` deploys to the live site through Vercel, so never
  merge or push to `main` without Jose's approval.
- **Teach as you go.** Use plain language, say what changes for visitors, then
  add a short explanation of the technical why. Define a term the first time.
- **Never look generic.** This is what frustrates Jose most. See below.
- Show visual work as phone and desktop screenshots.
- Reply in the language Jose writes in.

## Brand and copy

- Spanish comes first. It uses Salvadoran *vos* ("Reservá", "Unite",
  "podés"), never *tú*. English is a natural version, not a literal one.
- Be specific: name the town, the trail, the coffee, the person. If a sentence
  would fit any travel site, rewrite it.
- **Look chosen by Jose (2026-12-30): "La salida del sábado".** Flat `sol`,
  `crema`, `bosque`, `verde` and `rios` blocks, the painted-bus `Stripe`, the
  departure board, the paper `Ticket`, headlines in `font-display`. The guide
  speaks first ("Hola, soy…"). New public screens follow it: no gradients,
  default Tailwind colors, emoji icons or template layouts.
- In `public/`, only `landing/hero.jpg` and `foto1`-`foto3.jpg` look like the
  real Ahuachapán. The rest look like stock: don't use them without asking.
- Don't say "certificados" until real guides are certified.
- Never invent guides, reviews, prices or certifications. Guides and
  experiences are real people and offers that Jose adds in `/admin`.

## Commands

- `npm run dev`: local site on port 3000
- `npm run lint` and `npm run build`: both must pass before pushing. They are
  independent, so run them at the same time.
- Most pages fail without the two `NEXT_PUBLIC_SUPABASE_*` variables set. In a
  fresh environment, use dummy values plus a stub server, never production.
- To test against a real database, run `npx supabase start` outside this repo
  (needs Docker), load `schema.sql`, and point the two variables at it.
- There is no test suite. Check behavior in a browser, in both `/es` and `/en`.

## Things that are easy to get wrong

- **Waitlist mode is on unless `WAITLIST_MODE=off`.** While on, `src/proxy.ts`
  redirects every localized page except the home, terms and privacy pages.
  Signed-in admins can open the rest, so Jose can preview on the live site.
  The new home is at `/es/inicio` meanwhile; link home with `homePath()`.
- **There are two root layouts**, `[locale]/layout.tsx` and `admin/layout.tsx`,
  so `<html lang>` can match the language. Shared markup is in `HtmlShell.tsx`;
  don't add `src/app/layout.tsx` back.
- **All interface text lives in both** `src/lib/i18n/dictionaries/es.json` and
  `en.json`. Add every key to both.
- **Guides and experiences live in the database**, read through
  `src/lib/catalog.ts`. RLS shows drafts to admins, so public lists must also
  filter by status. Guide phones and notes stay in `guide_contacts`, never in
  `guides`, which anyone can read.
- **Bookings go through `book_departure()`** in `schema.sql`, called by the
  server only. It locks the date so places can't be oversold, and holds them 30
  minutes unpaid. Places taken are always counted from `reservations`, never
  stored. A payment that arrives late is kept, and `/admin` flags the date.
- **"Today" means El Salvador's today.** The server runs in UTC, so use
  `src/lib/dates.ts`, and format dates on the server, not in client components.
- **Database changes are manual.** `supabase/schema.sql` must stay safe to
  re-run, and Jose has to run it in the Supabase SQL Editor. Say so clearly
  whenever a change needs it.
- **Free Supabase projects pause after about a week without database activity**,
  and sign-ups fail while paused. The daily cron in `vercel.json` calls
  `/api/keep-alive` to prevent that; page visits alone don't count.
- **Analytics:** Vercel Web Analytics runs on `[locale]` pages, not `/admin`.
  `SiteAnalytics.tsx` strips every query parameter except `utm_*`, because URLs
  can carry reservation and sign-in codes. Tag campaign links with `utm_source`.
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
- **An email must never break a booking:** send with `after()`. The state of
  the database, Wompi and Resend keys shows in `/admin/conexiones`.
- **Environment variables** live in Vercel and `.env.local`, never in git:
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

Leave out task status, change history, secrets, and anything obvious from the
code. Aim for under 130 lines. If it grows past that, trim before adding.
