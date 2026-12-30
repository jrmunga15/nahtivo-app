import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AppShell from "@/components/AppShell";
import AskResetForm from "@/components/account/AskResetForm";
import { getCurrentUser } from "@/lib/account";
import { afterLogin, loginPath } from "@/lib/contact";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isValidLocale } from "@/lib/i18n/config";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/cuenta/olvide">): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  const { account } = await getDictionary(locale);
  return {
    title: `${account.reset.askTitle} | Nahtivo`,
    robots: { index: false },
  };
}

export default async function ForgotPasswordPage({
  params,
  searchParams,
}: PageProps<"/[locale]/cuenta/olvide">) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const redirectTo = afterLogin((await searchParams).redirect, locale);
  const [dict, { user }] = await Promise.all([
    getDictionary(locale),
    getCurrentUser(),
  ]);

  return (
    <AppShell locale={locale} dict={dict}>
      <AskResetForm
        locale={locale}
        dict={dict}
        redirectTo={redirectTo}
        email={user?.email}
        loginHref={loginPath(redirectTo, locale)}
      />
    </AppShell>
  );
}
