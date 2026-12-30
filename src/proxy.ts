import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isWaitlistMode } from "@/lib/siteMode";

// "reserva" holds the private pages of people who already booked. The two
// password pages also serve /admin, which stays open.
const waitlistAllowedPages =
  /^(terminos|privacidad|reserva|cuenta\/(olvide|clave))(\/|$)/;

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const localePage = pathname.match(/^\/(es|en)\/(.+)$/);
  const isClosedPage =
    isWaitlistMode() &&
    localePage !== null &&
    !waitlistAllowedPages.test(localePage[2]);

  // An address without a language, like /tours: try it in Spanish, where a
  // wrong one gets our own "not found" page. "." and "_" are files and Vercel.
  if (/^\/(?!(?:es|en|admin|api)(?:\/|$))[^/._-][^.]*$/.test(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = `/es${pathname}`;
    return NextResponse.redirect(url);
  }

  let response = NextResponse.next({ request });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Keeps any session cookie that was just refreshed, or the user would be
  // signed out by the redirect.
  const redirectTo = (path: string) => {
    const url = request.nextUrl.clone();
    url.pathname = path;
    url.search = "";
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  };

  if (!supabaseUrl || !supabaseAnonKey) {
    return isClosedPage ? redirectTo(`/${localePage[1]}`) : response;
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isAdmin = async () => {
    // Customers are signed-in Supabase users too, so a session is not enough:
    // only profiles flagged is_admin count.
    if (!user) return false;
    const { data: profile } = await supabase
      .from("profiles")
      .select("is_admin")
      .eq("id", user.id)
      .single();
    return profile?.is_admin === true;
  };

  // Admins can open the closed pages, to preview the site before it opens.
  if (isClosedPage && !(await isAdmin())) {
    return redirectTo(`/${localePage[1]}`);
  }

  if (pathname === "/admin/login") {
    if (user) return redirectTo("/admin");
  } else if (pathname.startsWith("/admin")) {
    if (!user) return redirectTo("/admin/login");
    if (!(await isAdmin())) return redirectTo("/");
  }

  return response;
}

export const config = {
  // Runs on every page (except static assets) so Supabase session cookies
  // get refreshed everywhere, not just under /admin — otherwise customer
  // sessions on /cuenta and booking pages would silently expire.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|gif|ico)$).*)",
  ],
};
