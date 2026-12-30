import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import AppShell from "@/components/AppShell";
import SignUpForm from "@/components/account/SignUpForm";
import { getCurrentUser } from "@/lib/account";
import { loginPath, safeRedirect } from "@/lib/contact";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isValidLocale } from "@/lib/i18n/config";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/cuenta/registro">): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  const { account } = await getDictionary(locale);
  return { title: `${account.signUp.title} | Nahtivo` };
}

export default async function SignUpPage({
  params,
  searchParams,
}: PageProps<"/[locale]/cuenta/registro">) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const redirectTo = safeRedirect(
    (await searchParams).redirect,
    `/${locale}/cuenta`,
  );

  const { user } = await getCurrentUser();
  if (user) redirect(redirectTo);
  const dict = await getDictionary(locale);

  return (
    <AppShell locale={locale} dict={dict}>
      <SignUpForm
        locale={locale}
        dict={dict}
        redirectTo={redirectTo}
        loginHref={loginPath(redirectTo, locale)}
      />
    </AppShell>
  );
}
