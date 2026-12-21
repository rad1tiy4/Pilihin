import { createServerClient } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/env";
import type { Database } from "@/types/database";

const VALID_OTP_TYPES: readonly EmailOtpType[] = [
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
];

function isEmailOtpType(value: string): value is EmailOtpType {
  return (VALID_OTP_TYPES as readonly string[]).includes(value);
}

/**
 * Route Handler untuk callback OAuth Google & konfirmasi email Supabase.
 * Menulis cookie sesi langsung pada respons redirect agar tidak hilang di Cloudflare Workers.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const otpType = searchParams.get("type");
  const oauthError = searchParams.get("error");
  const nextPath = searchParams.get("next");
  const safeNext =
    nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
      ? nextPath
      : "/";

  const { url, anonKey, isConfigured } = getSupabaseConfig();
  if (!isConfigured) {
    return NextResponse.redirect(new URL("/login?config=missing", origin));
  }

  if (oauthError) {
    const errorCode =
      oauthError === "access_denied" ? "oauth_cancelled" : "oauth_failed";
    return NextResponse.redirect(new URL(`/login?error=${errorCode}`, origin));
  }

  const hasCode = Boolean(code);
  const hasOtp = Boolean(tokenHash && otpType && isEmailOtpType(otpType));

  if (!hasCode && !hasOtp) {
    return NextResponse.redirect(new URL("/login?error=missing_code", origin));
  }

  const successResponse = NextResponse.redirect(new URL(safeNext, origin));
  successResponse.headers.set("Cache-Control", "no-store");

  const supabase = createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value, options }) =>
          successResponse.cookies.set(name, value, options),
        );
        Object.entries(headers).forEach(([key, value]) =>
          successResponse.headers.set(key, value),
        );
      },
    },
  });

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      const msg = error.message.toLowerCase();
      const errCode =
        msg.includes("code verifier") || msg.includes("pkce")
          ? "pkce_missing"
          : "oauth_failed";
      return NextResponse.redirect(new URL(`/login?error=${errCode}`, origin));
    }
    return successResponse;
  }

  if (tokenHash && otpType && isEmailOtpType(otpType)) {
    const { error } = await supabase.auth.verifyOtp({
      type: otpType,
      token_hash: tokenHash,
    });
    if (error) {
      return NextResponse.redirect(new URL("/login?error=oauth_failed", origin));
    }
    return successResponse;
  }

  return NextResponse.redirect(new URL("/login?error=missing_code", origin));
}
