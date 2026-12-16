import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

/**
 * Memastikan path tujuan redirect bersifat relatif dan aman dari open redirect.
 */
function getSafeRedirectPath(nextParam: string | null): string {
  if (!nextParam || !nextParam.startsWith("/") || nextParam.startsWith("//")) {
    return "/";
  }
  return nextParam;
}

/**
 * Route Handler untuk callback OAuth Google / konfirmasi email Supabase.
 * Menukar `code` menjadi sesi cookie lalu mengarahkan pengguna ke halaman utama.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const oauthError = searchParams.get("error");
  const safeNext = getSafeRedirectPath(searchParams.get("next"));

  if (!getSupabaseConfig().isConfigured) {
    return NextResponse.redirect(new URL("/login?config=missing", origin));
  }

  if (oauthError) {
    const errorCode =
      oauthError === "access_denied" ? "oauth_cancelled" : "oauth_failed";
    return NextResponse.redirect(new URL(`/login?error=${errorCode}`, origin));
  }

  if (!code) {
    return NextResponse.redirect(new URL("/login?error=missing_code", origin));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(new URL("/login?error=oauth_failed", origin));
  }

  const forwardedHost = request.headers.get("x-forwarded-host");
  const isLocalEnv = process.env.NODE_ENV === "development";

  if (!isLocalEnv && forwardedHost) {
    return NextResponse.redirect(`https://${forwardedHost}${safeNext}`);
  }

  return NextResponse.redirect(new URL(safeNext, origin));
}
