"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

// Query strings can carry private values (reservation codes, sign-in codes),
// so only campaign tags like utm_source ever leave the browser.
function keepOnlyCampaignTags(event: BeforeSendEvent): BeforeSendEvent {
  const url = new URL(event.url);
  for (const key of [...url.searchParams.keys()]) {
    if (!key.startsWith("utm_")) url.searchParams.delete(key);
  }
  url.hash = "";
  return { ...event, url: url.toString() };
}

export default function SiteAnalytics() {
  return <Analytics beforeSend={keepOnlyCampaignTags} />;
}
