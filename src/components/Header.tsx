import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { getCurrentUser } from "@/lib/account";
import { homePath } from "@/lib/siteMode";
import HeaderBar from "./HeaderBar";

export default async function Header({
  locale,
  dict,
}: {
  locale: Locale;
  dict: Dictionary;
}) {
  const { user } = await getCurrentUser();
  return (
    <HeaderBar
      locale={locale}
      nav={dict.nav}
      home={homePath(locale)}
      signedOut={!user}
    />
  );
}
