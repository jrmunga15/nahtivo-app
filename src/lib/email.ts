import "server-only";

export const SITE_URL = "https://www.nahtivo.com";

export const notifyEmails = () =>
  (process.env.NOTIFY_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim())
    .filter(Boolean);

export const isEmailConfigured = () =>
  Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

// A booking must never fail because an email did, so this reports problems
// instead of throwing.
export async function sendEmail({
  to,
  subject,
  html,
  text,
  key,
}: {
  to: string[];
  subject: string;
  html: string;
  text: string;
  // Resend ignores a repeated key for a day, so a retry can't send it twice.
  key: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (!isEmailConfigured()) {
    console.warn(`Email not configured, skipped: ${key}`);
    return { ok: false, error: "not_configured" };
  }
  if (to.length === 0) return { ok: false, error: "no_recipient" };

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
        "Idempotency-Key": key,
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to,
        subject,
        html,
        text,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (res.ok) return { ok: true };
    const detail = (await res.text().catch(() => "")).slice(0, 300);
    console.error(`Email failed (${res.status}): ${key} ${detail}`);
    return { ok: false, error: `${res.status} ${detail}` };
  } catch (error) {
    console.error(`Email failed: ${key}`, error);
    return { ok: false, error: "network" };
  }
}

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

type Content = {
  title: string;
  intro: string;
  rows: [label: string, value: string][];
  outro?: string;
  buttons?: { label: string; href: string }[];
  // Small print after the buttons.
  note?: string;
};

// Email programs ignore stylesheets, so the look is inline and very simple.
export function renderEmail({
  title,
  intro,
  rows,
  outro,
  buttons = [],
  note,
}: Content) {
  const e = (value: string) => escapeHtml(value).replace(/\n/g, "<br>");
  const table = rows.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border:3px solid #0d3d2b;border-radius:12px">${rows
        .map(
          ([label, value]) =>
            `<tr><td style="padding:10px 16px"><div style="font-size:13px">${e(label)}</div><div style="font-weight:bold">${e(value)}</div></td></tr>`,
        )
        .join("")}</table>`
    : "";
  const html = `<!doctype html><html><body style="margin:0;background:#fff7e6;color:#0d3d2b;font-family:Verdana,Arial,sans-serif;font-size:16px;line-height:1.55">
<div style="background:#0d3d2b;color:#ffffff;padding:18px 24px;font-size:20px;font-weight:bold">Nahtivo</div>
<div style="height:8px;background:#f5a623"></div>
<div style="max-width:560px;margin:0 auto;padding:28px 24px">
<h1 style="font-size:26px;line-height:1.2;margin:0 0 14px">${e(title)}</h1>
<p style="margin:0 0 20px">${e(intro)}</p>
${table}
${outro ? `<p style="margin:20px 0 0">${e(outro)}</p>` : ""}
${buttons
  .map(
    ({ label, href }) =>
      `<p style="margin:20px 0 0"><a href="${escapeHtml(href)}" style="display:inline-block;background:#1a6b47;color:#ffffff;text-decoration:none;font-weight:bold;padding:13px 20px;border-radius:10px">${e(label)}</a></p>`,
  )
  .join("")}
${note ? `<p style="margin:20px 0 0">${e(note)}</p>` : ""}
</div></body></html>`;

  const text = [
    title,
    intro,
    rows.map(([label, value]) => `${label}: ${value}`).join("\n"),
    outro,
    ...buttons.map(({ label, href }) => `${label}: ${href}`),
    note,
  ]
    .filter(Boolean)
    .join("\n\n");

  return { html, text };
}
