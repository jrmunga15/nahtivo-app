import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import AppShell from "@/components/AppShell";
import AccountScreen from "@/components/account/AccountScreen";
import { accountButton, accountLink } from "@/components/account/styles";
import ConfirmEmail, {
  OldSignUpLink,
} from "@/components/account/ConfirmEmail";
import { getCurrentUser } from "@/lib/account";
import { loginPath, safeRedirect } from "@/lib/contact";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isValidLocale } from "@/lib/i18n/config";
import { readSignUpKey } from "@/lib/sign-up";
import { SIGN_UP_COOKIE } from "@/lib/sign-up-cookie";
import { fingerprint } from "@/lib/visitor";

// The address holds a one-time key: keep it out of search engines and don't
// tell other sites about it.
export async function generateMetadata({
  params,
}: PageProps<"/[locale]/cuenta/confirmar">): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  const { account } = await getDictionary(locale);
  return {
    title: `${account.confirm.title} | Nahtivo`,
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}

export default async function ConfirmPage({
  params,
  searchParams,
}: PageProps<"/[locale]/cuenta/confirmar">) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const search = await searchParams;
  const redirectTo = safeRedirect(search.redirect, `/${locale}/cuenta`);
  const dict = await getDictionary(locale);
  const t = dict.account.confirm;
  const link = await readSignUpKey(search.clave);

  if (link?.state === "confirmed") {
    const { user } = await getCurrentUser();
    if (user?.id === link.userId) redirect(redirectTo);
  }

  const props = link && {
    locale,
    dict,
    email: link.email,
    linkKey: String(search.clave),
    redirectTo,
  };

  return (
    <AppShell locale={locale} dict={dict}>
      {props && link.state === "ready" && (
        <ConfirmEmail
          {...props}
          sameBrowser={
            (await cookies()).get(SIGN_UP_COOKIE)?.value ===
            fingerprint(link.email)
          }
        />
      )}
      {props && link.state === "old" && <OldSignUpLink {...props} />}
      {link?.state === "confirmed" && (
        <AccountScreen title={t.doneTitle} body={<p>{t.doneBody}</p>}>
          <Link
            href={loginPath(redirectTo, locale)}
            className={`${accountButton} mt-0 flex items-center justify-center`}
          >
            {dict.account.signIn.submit}
          </Link>
        </AccountScreen>
      )}
      {!link && (
        <AccountScreen
          title={dict.account.reset.badLinkTitle}
          body={<p>{t.brokenBody}</p>}
        >
          <div className="flex flex-col items-start">
            <Link href={`/${locale}/cuenta/registro`} className={accountLink}>
              {t.startOver}
            </Link>
            <Link href={loginPath(redirectTo, locale)} className={accountLink}>
              {dict.account.reset.backToLogin}
            </Link>
          </div>
        </AccountScreen>
      )}
    </AppShell>
  );
}
