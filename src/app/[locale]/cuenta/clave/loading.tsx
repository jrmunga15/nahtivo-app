import { locale as currentLocale } from "next/root-params";
import AppShell from "@/components/AppShell";
import AccountScreen from "@/components/account/AccountScreen";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { defaultLocale, isValidLocale } from "@/lib/i18n/config";

export default async function NewPasswordLoading() {
  const value = await currentLocale();
  const locale = value && isValidLocale(value) ? value : defaultLocale;
  const dict = await getDictionary(locale);

  return (
    <AppShell locale={locale} dict={dict} loading>
      <AccountScreen
        title={dict.account.reset.loadingTitle}
        body={<p role="status">{dict.account.reset.loadingBody}</p>}
      />
    </AppShell>
  );
}
