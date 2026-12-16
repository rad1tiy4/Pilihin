"use client";

import { Suspense, useMemo, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Dices,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Sparkles,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type AuthMode = "login" | "register";

function translateAuthError(rawMessage: string): string {
  const msg = rawMessage.toLowerCase();

  if (msg.includes("invalid login credentials")) {
    return "Email atau password masih salah nih. Coba cek lagi ya.";
  }
  if (msg.includes("email not confirmed")) {
    return "Email kamu belum dikonfirmasi. Cek kotak masuk atau folder spam dulu ya.";
  }
  if (msg.includes("user already registered")) {
    return "Email ini udah terdaftar. Langsung pindah ke tab Masuk aja!";
  }
  if (msg.includes("password should be at least 6 characters")) {
    return "Password minimal 6 karakter ya biar akunmu aman.";
  }
  if (msg.includes("unable to validate email address")) {
    return "Format email kayaknya kurang pas. Coba cek lagi ya.";
  }
  if (msg.includes("rate limit")) {
    return "Terlalu banyak percobaan dalam waktu singkat. Tunggu sebentar lalu coba lagi ya.";
  }
  if (msg.includes("kredensial supabase")) {
    return rawMessage;
  }

  return "Ada kendala saat memproses akunmu. Coba beberapa saat lagi ya.";
}

function LoginCard() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isEmailLoading, setIsEmailLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const queryFeedback = useMemo(() => {
    const configStatus = searchParams.get("config");
    const errorParam = searchParams.get("error");

    if (configStatus === "missing") {
      return {
        type: "warning" as const,
        text: "Kredensial Supabase di .env.local belum diisi. Lengkapi URL dan Anon Key dulu supaya login bisa jalan.",
      };
    }

    if (errorParam === "oauth_cancelled") {
      return {
        type: "error" as const,
        text: "Login Google dibatalkan. Santai, kamu bisa coba lagi kapan aja.",
      };
    }

    if (errorParam === "oauth_failed" || errorParam === "missing_code") {
      return {
        type: "error" as const,
        text: "Login Google sempat terputus. Yuk coba klik tombol Google lagi.",
      };
    }

    return null;
  }, [searchParams]);

  const isBusy = isGoogleLoading || isEmailLoading;

  function handleModeChange(nextMode: AuthMode) {
    if (isBusy) return;
    setMode(nextMode);
    setErrorMessage(null);
    setSuccessMessage(null);
  }

  async function handleGoogleLogin() {
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsGoogleLoading(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) {
        setErrorMessage(translateAuthError(error.message));
        setIsGoogleLoading(false);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal terhubung ke Google.";
      setErrorMessage(translateAuthError(message));
      setIsGoogleLoading(false);
    }
  }

  async function handleEmailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage("Isi alamat email kamu dulu ya.");
      return;
    }

    if (!password) {
      setErrorMessage("Jangan lupa isi password-nya ya.");
      return;
    }

    if (mode === "register" && password.length < 6) {
      setErrorMessage("Password minimal 6 karakter ya biar aman.");
      return;
    }

    setIsEmailLoading(true);

    try {
      const supabase = createClient();

      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });

        if (error) {
          setErrorMessage(translateAuthError(error.message));
          setIsEmailLoading(false);
          return;
        }

        router.push("/");
        router.refresh();
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) {
        setErrorMessage(translateAuthError(error.message));
        setIsEmailLoading(false);
        return;
      }

      if (data.session) {
        router.push("/");
        router.refresh();
        return;
      }

      setSuccessMessage(
        "Akun berhasil dibuat! Cek kotak masuk email kamu buat klik link konfirmasi sebelum masuk ya."
      );
      setPassword("");
      setIsEmailLoading(false);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal memproses akun.";
      setErrorMessage(translateAuthError(message));
      setIsEmailLoading(false);
    }
  }

  const activeError =
    errorMessage ??
    (queryFeedback?.type === "error" ? queryFeedback.text : null);

  return (
    <div className="w-full max-w-md">
      {/* Brand Header */}
      <div className="mb-6 flex flex-col items-center text-center">
        <div className="mb-3 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400 text-zinc-950 shadow-lg shadow-amber-400/20">
          <Dices className="h-7 w-7 stroke-[2.25]" />
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-zinc-100">
          Pilihin
        </h1>
        <p className="mt-1.5 text-sm text-zinc-400">
          Nggak usah capek mikir, biar sistem yang bantu pilihin aktivitasmu.
        </p>
      </div>

      {/* Main Card */}
      <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl shadow-black/50 sm:p-8">
        {/* Mode Switcher */}
        <div
          role="tablist"
          aria-label="Pilih mode autentikasi"
          className="mb-6 grid grid-cols-2 gap-1 rounded-full border border-zinc-800 bg-zinc-950 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            disabled={isBusy}
            onClick={() => handleModeChange("login")}
            className={`min-h-[44px] rounded-full px-4 text-sm font-semibold transition-all duration-150 active:scale-95 motion-reduce:transition-none ${
              mode === "login"
                ? "bg-amber-400/15 text-amber-300 border border-amber-400/40"
                : "text-zinc-400 hover:text-zinc-200 border border-transparent"
            }`}
          >
            Masuk
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            disabled={isBusy}
            onClick={() => handleModeChange("register")}
            className={`min-h-[44px] rounded-full px-4 text-sm font-semibold transition-all duration-150 active:scale-95 motion-reduce:transition-none ${
              mode === "register"
                ? "bg-amber-400/15 text-amber-300 border border-amber-400/40"
                : "text-zinc-400 hover:text-zinc-200 border border-transparent"
            }`}
          >
            Daftar Akun
          </button>
        </div>

        {/* Setup Warning Banner (jika .env.local masih placeholder) */}
        {queryFeedback?.type === "warning" && !errorMessage && (
          <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-xs leading-relaxed text-amber-200">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <p className="break-words">{queryFeedback.text}</p>
          </div>
        )}

        {/* Error Banner */}
        {activeError && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs leading-relaxed text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <p className="break-words">{activeError}</p>
          </div>
        )}

        {/* Success Banner */}
        {successMessage && (
          <div
            role="status"
            className="mb-5 flex items-start gap-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs leading-relaxed text-emerald-200"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <p className="break-words">{successMessage}</p>
          </div>
        )}

        {/* Google OAuth Button */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={isBusy}
          className="flex min-h-[48px] w-full items-center justify-center gap-3 rounded-2xl border border-zinc-700 bg-zinc-800/80 px-4 text-sm font-semibold text-zinc-100 transition-all duration-150 hover:bg-zinc-800 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
        >
          {isGoogleLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-amber-300" />
              <span>Menyambungkan ke Google...</span>
            </>
          ) : (
            <>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="h-4 w-4 shrink-0"
              >
                <path
                  fill="#EA4335"
                  d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.8 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.8 9.1-9.2 0-.6-.1-1.1-.2-1.6H12z"
                />
                <path
                  fill="#34A853"
                  d="M3.7 7.3l3.2 2.3C7.7 7.8 9.7 6.5 12 6.5c1.8 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 8.3 2.5 5.1 4.6 3.7 7.3z"
                />
                <path
                  fill="#FBBC05"
                  d="M12 21.5c2.5 0 4.6-.8 6.2-2.3l-2.9-2.4c-.8.6-1.8 1-3.3 1-3.8 0-5.2-2.6-5.4-3.8l-3.2 2.4c1.4 3 4.6 5.1 8.6 5.1z"
                />
                <path
                  fill="#4285F4"
                  d="M21.1 12.3c0-.6-.1-1.1-.2-1.6H12v3.9h5.4c-.3 1.4-1.1 2.5-2.1 3.2l2.9 2.4c1.7-1.6 2.9-4 2.9-7.9z"
                />
              </svg>
              <span>Lanjut dengan Google</span>
            </>
          )}
        </button>

        {/* Divider */}
        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-zinc-800" />
          <span className="text-xs font-medium text-zinc-500">
            atau pakai email
          </span>
          <div className="h-px flex-1 bg-zinc-800" />
        </div>

        {/* Email & Password Form */}
        <form onSubmit={handleEmailSubmit} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-xs font-semibold tracking-wide text-zinc-300"
            >
              Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isBusy}
                placeholder="kamu@contoh.com"
                className="min-h-[46px] w-full rounded-2xl border border-zinc-800 bg-zinc-950 pl-10 pr-4 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-400/70 focus:outline-none focus:ring-2 focus:ring-amber-400/20 disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="password"
                className="block text-xs font-semibold tracking-wide text-zinc-300"
              >
                Password
              </label>
              {mode === "register" && (
                <span className="font-mono text-xs text-zinc-500">
                  Min. 6 karakter
                </span>
              )}
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isBusy}
                placeholder="Masukkan password kamu"
                className="min-h-[46px] w-full rounded-2xl border border-zinc-800 bg-zinc-950 pl-10 pr-12 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-400/70 focus:outline-none focus:ring-2 focus:ring-amber-400/20 disabled:opacity-60"
              />
              <button
                type="button"
                aria-label={
                  showPassword ? "Sembunyikan password" : "Lihat password"
                }
                onClick={() => setShowPassword((prev) => !prev)}
                disabled={isBusy}
                className="absolute right-1 top-1/2 flex h-[44px] w-[44px] -translate-y-1/2 items-center justify-center rounded-xl text-zinc-400 hover:text-zinc-200 focus:outline-none"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isBusy}
            className="mt-2 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 px-5 text-sm font-bold text-zinc-950 shadow-lg shadow-amber-400/15 transition-all duration-150 hover:bg-amber-300 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
          >
            {isEmailLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Sebentar ya...</span>
              </>
            ) : (
              <span>
                {mode === "login" ? "Masuk Sekarang" : "Buat Akun Baru"}
              </span>
            )}
          </button>
        </form>
      </div>

      {/* Footer note */}
      <p className="mt-5 text-center text-xs text-zinc-500">
        Daftar pilihanmu aman tersinkron antara laptop dan HP.
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="relative flex flex-1 items-center justify-center overflow-hidden bg-zinc-950 px-4 py-10">
      {/* Subtle warm ambient background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-amber-400/10 blur-3xl"
      />

      <Suspense
        fallback={
          <div className="w-full max-w-md rounded-3xl border border-zinc-800 bg-zinc-900 p-8 text-center text-sm text-zinc-400">
            Menyiapkan halaman masuk...
          </div>
        }
      >
        <LoginCard />
      </Suspense>
    </main>
  );
}
