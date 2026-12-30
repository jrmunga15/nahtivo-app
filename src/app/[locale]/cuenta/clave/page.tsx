import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AppShell from "@/components/AppShell";
import AskResetForm from "@/components/account/AskResetForm";
import NewPasswordForm from "@/components/account/NewPasswordForm";
import { afterLogin, loginPath } from "@/lib/contact";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isValidLocale } from "@/lib/i18n/config";
import { readResetKey } from "@/lib/password-reset";

// The address holds a one-time key: keep it out of search engines and don't
// tell other sites about it.
export async function generateMetadata({
  params,
}: PageProps<"/[locale]/cuenta/clave">): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  const { account } = await getDictionary(locale);
  return {
    title: `${account.reset.newTitle} | Nahtivo`,
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}

export default async function NewPasswordPage({
  params,
  searchParams,
}: PageProps<"/[locale]/cuenta/clave">) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const search = await searchParams;
  const dict = await getDictionary(locale);
  const reset = await readResetKey(search.clave);

  const redirectTo = afterLogin(search.redirect, locale);
  const shared = {
    locale,
    dict,
    redirectTo,
    loginHref: loginPath(redirectTo, locale),
  };

  return (
    <AppShell locale={locale} dict={dict}>
      {reset ? (
        <NewPasswordForm
          {...shared}
          email={reset.email}
          resetKey={String(search.clave)}
        />
      ) : (
        <AskResetForm {...shared} badLink />
      )}
    </AppShell>
  );
}
