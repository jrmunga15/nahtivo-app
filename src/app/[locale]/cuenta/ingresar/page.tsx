import { notFound, redirect } from "next/navigation";
import { isValidLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getCurrentUser } from "@/lib/account";
import { safeRedirect } from "@/lib/contact";
import { isEmailConfigured } from "@/lib/email";
import AppShell from "@/components/AppShell";
import AccountScreen from "@/components/account/AccountScreen";
import SignInForm from "@/components/account/SignInForm";

export default async function SignInPage({
  params,
  searchParams,
}: PageProps<"/[locale]/cuenta/ingresar">) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const search = await searchParams;
  const redirectTo = safeRedirect(search.redirect, `/${locale}/cuenta`);

  const { user } = await getCurrentUser();
  if (user) redirect(redirectTo);

  const dict = await getDictionary(locale);
  const t = dict.account.signIn;

  const signUpHref = `/${locale}/cuenta/registro${
    redirectTo !== `/${locale}/cuenta`
      ? `?redirect=${encodeURIComponent(redirectTo)}`
      : ""
  }`;

  return (
    <AppShell locale={locale} dict={dict}>
      <AccountScreen title={t.title} body={<p>{t.subtitle}</p>}>
        <SignInForm
          dict={dict}
          redirectTo={redirectTo}
          signUpHref={signUpHref}
          resetHref={
            isEmailConfigured()
              ? `/${locale}/cuenta/olvide?${new URLSearchParams({ redirect: redirectTo })}`
              : undefined
          }
          findHref={`/${locale}/reserva`}
        />
      </AccountScreen>
    </AppShell>
  );
}
