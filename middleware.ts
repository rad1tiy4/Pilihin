import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/env";

/**
 * Menyalin cookie dan header cache-control dari respons Supabase
 * ke respons redirect agar token yang baru di-refresh tidak hilang.
 */
function createRedirectResponse(
  targetUrl: URL,
  sourceResponse: NextResponse,
): NextResponse {
  const redirectResponse = NextResponse.redirect(targetUrl);

  sourceResponse.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie);
  });

  const cacheControl = sourceResponse.headers.get("Cache-Control");
  if (cacheControl) {
    redirectResponse.headers.set("Cache-Control", cacheControl);
  }

  return redirectResponse;
}

/**
 * Middleware Next.js untuk me-refresh sesi Supabase Auth secara otomatis
 * serta melindungi daftar pribadi.
 */
export async function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  // Jika Supabase mengembalikan callback OAuth / verifikasi email ke "/" atau "/login"
  // (mis. fallback Site URL), teruskan langsung ke /auth/callback agar code tidak terbuang.
  if (
    pathname !== "/auth/callback" &&
    (searchParams.has("code") ||
      (searchParams.has("token_hash") && searchParams.has("type")))
  ) {
    const callbackUrl = request.nextUrl.clone();
    callbackUrl.pathname = "/auth/callback";
    return NextResponse.redirect(callbackUrl);
  }

  if (
    ["/langsung", "/langsung/inspirasi", "/langsung/panduan", "/privasi"].includes(
      pathname,
    )
  ) {
    return NextResponse.next();
  }

  const { url, anonKey, isConfigured } = getSupabaseConfig();

  // Jika kredensial Supabase belum diisi di .env.local, hindari crash saat lokal dev
  if (!isConfigured) {
    if (pathname === "/login" || pathname.startsWith("/auth/")) {
      return NextResponse.next({ request });
    }
    const guestUrl = request.nextUrl.clone();
    guestUrl.pathname = "/langsung";
    guestUrl.search = "";
    return NextResponse.redirect(guestUrl);
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options),
        );
        Object.entries(headers).forEach(([key, value]) =>
          supabaseResponse.headers.set(key, value),
        );
      },
    },
  });

  // Wajib memanggil getUser() agar token session divalidasi & di-refresh bila kadaluarsa
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isAuthRoute = pathname === "/login" || pathname.startsWith("/auth/");

  if (!user && !isAuthRoute) {
    const guestUrl = request.nextUrl.clone();
    guestUrl.pathname = "/langsung";
    return createRedirectResponse(guestUrl, supabaseResponse);
  }

  if (user && pathname === "/login") {
    const homeUrl = request.nextUrl.clone();
    homeUrl.pathname = "/";
    homeUrl.search = "";
    return createRedirectResponse(homeUrl, supabaseResponse);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest\\.webmanifest|sw\\.js|offline\\.html|robots\\.txt|sitemap\\.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
