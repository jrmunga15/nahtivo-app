# Nahtivo design guide: "La salida del sábado"

Chosen by Jose on 2026-12-30. For every page a traveler sees. The admin panel
stays plain. Think of a painted bus, a departure board and a paper ticket. The
person comes first: the guide speaks before anything is sold.

## Colors

Flat blocks of color, one per section. Defined in `src/app/globals.css`.

| Name | Color | Use |
|---|---|---|
| `sol` | #f5a623 | Openings and closings, dates on the board |
| `crema` | #fff7e6 | Reading sections, behind tickets |
| `bosque` | #0d3d2b | Text, borders, header, footer, board |
| `verde` | #1a6b47 | Main button, links, small accents |
| `rios` | #1e6fbf | Towns, stripe |
| white | #ffffff | Cards, tickets, form fields |

- Normal text has a contrast of at least 4.5. These pairs pass: `bosque` on
  `sol`, `crema` or white; white on `bosque`, `verde` or `rios`; `sol` on
  `bosque`.
- Never white text on `sol`, or `sol` text on `crema`.
- Quieter text on white or `crema`: `bosque` at 70% or darker. On `sol`: full
  `bosque` only.
- Red (`red-700`) only for errors and cancelling, never decoration.

## Lettering

- `font-display` (Bowlby One): headlines, names, dates, prices, main buttons.
  A few words, never a paragraph.
- `font-body` (Karla): everything else. Reading text 20px, details 18px,
  nothing under 16px except small labels at 15px.
- Sentence case. No all-caps headlines.

## Buttons

- Main: `verde` with white `font-display`, 56px high, `rounded-xl`. On `sol`,
  use `bosque`.
- Second choice: white with a 4px `bosque` border, same size.
- Small actions: underlined bold text, at least 44px to tap.
- One main button per section. It says what happens: "Continuar al pago", not
  "Enviar".

## Forms

- Label always visible above the field. A placeholder is never the label.
- Fields 48px high, 18px text, white, `rounded-lg`, 2px border in `bosque` at
  60% or darker.
- Errors go right under the field, in bold red, linked to it, and say how to
  fix it. Keep what the person typed.
- Use the right phone keyboard and autofill for email, phone and name.
- Ask only for what the booking needs.
- Passwords: one field with a "Mostrar" button (`PasswordField`), never typed
  twice. Account pages use `AccountScreen`.

## Spacing and shapes

- Content up to 1160px wide; 20px side margins on phones, 32px from tablets.
- Sections: 56px above and below on phones, 80px on desktop.
- Cards, photos and tickets: 4px `bosque` border, `rounded-2xl`.
- Use `Stripe` under the header and above the footer, `Ticket` for anything
  booked or paid.

## Every screen has

- An empty version that still looks finished, a loading version, and an error
  version that says what happened and what to do next.
- A way to reach "Salidas", "Guías" and the account from a phone.

## Avoid

- Gradients, shadows, glass effects, default Tailwind colors, emoji as icons
- Template layouts: three icons in a row, centered hero with two buttons
- Stock photos, fake people, reviews, numbers or urgency
- Sentences that would fit any travel site
