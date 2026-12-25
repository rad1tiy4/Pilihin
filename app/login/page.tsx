"use client";

import { Suspense, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Sparkles,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

import { Brand, ThemeButton } from "@/components/Brand";
import { Mascot } from "@/components/Mascot";

import { ArrowRight, ArrowLeft } from "lucide-react";
type AuthMode = "login" | "register";

function translateAuthError(rawMessage: string): string {
  const msg = rawMessage.toLowerCase();

  if (msg.includes("invalid login credentials")) {
    return "Email atau kata sandi masih salah nih. Coba cek lagi ya.";
  }
  if (msg.includes("email not confirmed")) {
    return "Email belum dikonfirmasi. Kamu bisa kirim ulang email atau lanjut tanpa akun.";
  }
  if (msg.includes("user already registered")) {
    return "Email ini udah terdaftar. Coba masuk aja, ya.";
  }
  if (msg.includes("password should be at least 6 characters")) {
    return "Kata sandi minimal 6 karakter, ya.";
  }
  if (msg.includes("unable to validate email address")) {
    return "Format email kayaknya kurang pas. Coba cek lagi ya.";
  }
  if (msg.includes("rate limit")) {
    return "Terlalu banyak percobaan dalam waktu singkat. Tunggu sebentar lalu coba lagi ya.";
  }
  if (msg.includes("unacceptable audience")) {
    return "Versi aplikasi belum cocok dengan konfigurasi Google. Unduh update APK terbaru ya.";
  }
  if (msg.includes("nonce")) {
    return "Verifikasi sesi Google gagal cocok (nonce). Coba ulangi klik Lanjut dengan Google ya.";
  }
  if (msg.includes("kredensial supabase")) {
    return rawMessage;
  }

  return "Ada kendala saat memproses akunmu. Coba beberapa saat lagi ya.";
}

function LoginCard() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const destination = "/";
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isEmailLoading, setIsEmailLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingEmail, setPendingEmail] = useState("");
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const queryFeedback = useMemo(() => {
    const configStatus = searchParams.get("config");
    const errorParam = searchParams.get("error");

    if (configStatus === "missing") {
      return {
        type: "warning" as const,
        text: "Layanan akun belum tersedia. Kamu bisa pakai mode tamu dulu.",
      };
    }

    if (errorParam === "oauth_cancelled") {
      return {
        type: "error" as const,
        text: "Login Google dibatalkan. Santai, kamu bisa coba lagi kapan aja.",
      };
    }

    if (errorParam === "pkce_missing") {
      return {
        type: "error" as const,
        text: "Sesi login tidak cocok dengan browser ini. Silakan klik Masuk lagi dari halaman ini.",
      };
    }

    if (errorParam === "oauth_failed" || errorParam === "missing_code") {
      return {
        type: "error" as const,
        text: "Tautan masuk tidak valid atau sudah kedaluwarsa. Silakan coba lagi.",
      };
    }

    return null;
  }, [searchParams]);

  const isBusy = isGoogleLoading || isEmailLoading;

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      window.TimeCraftNative?.onAppReady?.();
    });
    return () => {
      window.cancelAnimationFrame(raf);
      if (typeof window !== "undefined") {
        delete window.__onTimeCraftGoogleToken;
        delete window.__onTimeCraftGoogleError;
        delete window.__onTimeCraftGoogleFallback;
      }
    };
  }, []);

  function handleModeChange(nextMode: AuthMode) {
    if (isBusy) return;
    setPendingEmail("");
    setMode(nextMode);
    setErrorMessage(null);
    setSuccessMessage(null);
  }

  async function resend() {
    if (isBusy || !pendingEmail) return;
    setIsEmailLoading(true);
    setSuccessMessage(null);
    setErrorMessage(null);
    try {
      const { error } = await createClient().auth.resend({
        type: "signup",
        email: pendingEmail,
        options: {
          emailRedirectTo: window.location.origin + "/auth/callback",
        },
      });
      if (error) throw error;
      setSuccessMessage(
        "Permintaan kirim ulang diterima. Kalau belum masuk, kamu bisa langsung pakai mode tamu.",
      );
      setPendingEmail("");
    } catch (err) {
      setErrorMessage(
        translateAuthError(err instanceof Error ? err.message : ""),
      );
    } finally {
      setIsEmailLoading(false);
    }
  }
  async function handleGoogleLogin() {
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsGoogleLoading(true);

    try {
      const supabase = createClient();

      // 1. Android Native APK: tampilkan pemilih akun Google langsung di dalam aplikasi (Credential Manager)
      if (typeof window !== "undefined" && window.TimeCraftNative?.signInWithGoogle) {
        window.__onTimeCraftGoogleToken = async (idToken: string, rawNonce: string) => {
          try {
            const { error } = await supabase.auth.signInWithIdToken({
              provider: "google",
              token: idToken,
              nonce: rawNonce,
            });
            if (error) {
              setErrorMessage(translateAuthError(error.message));
              setIsGoogleLoading(false);
              return;
            }
            router.push(destination);
            router.refresh();
          } catch (err) {
            const msg = err instanceof Error ? err.message : "Gagal masuk dengan Google.";
            setErrorMessage(translateAuthError(msg));
            setIsGoogleLoading(false);
          }
        };

        window.__onTimeCraftGoogleError = (code: string, message: string) => {
          if (code === "cancelled") {
            setErrorMessage("Login Google dibatalkan. Santai, kamu bisa pilih akun lagi kapan aja.");
          } else {
            setErrorMessage(message || "Gagal memilih akun Google di perangkat ini.");
          }
          setIsGoogleLoading(false);
        };

        // Fallback jika HP tidak punya Google Play Services: buka Custom Tab lalu langsung balik ke aplikasi via timecraft://auth/callback
        window.__onTimeCraftGoogleFallback = async () => {
          try {
            const { data, error } = await supabase.auth.signInWithOAuth({
              provider: "google",
              options: {
                redirectTo: "timecraft://auth/callback",
                skipBrowserRedirect: true,
              },
            });
            if (error || !data?.url) {
              setErrorMessage(translateAuthError(error?.message ?? "Gagal membuka login Google."));
              setIsGoogleLoading(false);
              return;
            }
            if (window.TimeCraftNative?.openAuthTab) {
              window.TimeCraftNative.openAuthTab(data.url);
            } else {
              window.location.href = data.url;
            }
          } catch (err) {
            const msg = err instanceof Error ? err.message : "Gagal membuka login Google.";
            setErrorMessage(translateAuthError(msg));
            setIsGoogleLoading(false);
          }
        };

        window.TimeCraftNative.signInWithGoogle();
        return;
      }

      // 2. Desktop Windows Rust (Tauri): loopback callback otomatis balik ke jendela aplikasi TimeCraft
      if (typeof window !== "undefined" && window.__TIMECRAFT_DESKTOP__?.startGoogleOAuth) {
        window.__onTimeCraftGoogleError = (code: string, message: string) => {
          if (code === "cancelled") {
            setErrorMessage(message || "Login Google dibatalkan. Kamu bisa coba lagi kapan aja.");
          } else {
            setErrorMessage(message || "Gagal menyambungkan Google di aplikasi desktop.");
          }
          setIsGoogleLoading(false);
        };

        const callbackUrl = window.__TIMECRAFT_DESKTOP__.getOAuthCallbackUrl();
        const { data, error } = await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: callbackUrl,
            skipBrowserRedirect: true,
          },
        });
        if (error || !data?.url) {
          setErrorMessage(translateAuthError(error?.message ?? "Gagal menyambungkan Google."));
          setIsGoogleLoading(false);
          return;
        }
        await window.__TIMECRAFT_DESKTOP__.startGoogleOAuth(data.url);
        return;
      }

      // 3. Browser web / PWA standar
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
      setErrorMessage("Jangan lupa isi kata sandi ya.");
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
          if (error.code === "email_not_confirmed")
            setPendingEmail(trimmedEmail);
          setErrorMessage(translateAuthError(error.message));
          setIsEmailLoading(false);
          return;
        }

        router.push(destination);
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
        router.push(destination);
        router.refresh();
        return;
      }

      setPendingEmail(trimmedEmail);
      setSuccessMessage(
        "Konfirmasi email diperlukan untuk akun baru. Kalau email belum masuk, kirim ulang atau pakai Google.",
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
    <div className="login-content">
      <h1>{mode === "login" ? "Masuk ke TimeCraft" : "Buat akun"}</h1>
      <p className="muted">Sinkronkan jadwalmu di HP dan laptop.</p>
      {queryFeedback?.type === "warning" && !errorMessage && (
        <div className="warning" role="status">
          <Sparkles size={18} />
          {queryFeedback.text}
        </div>
      )}
      {activeError && (
        <div role="alert" className="form-error">
          <AlertCircle size={18} />
          {activeError}
        </div>
      )}
      {successMessage && (
        <div className="form-success" role="status">
          <CheckCircle2 size={18} />
          {successMessage}
        </div>
      )}
      {pendingEmail && (
        <button
          className="text-action"
          type="button"
          disabled={isBusy}
          onClick={resend}
        >
          Kirim ulang email konfirmasi
        </button>
      )}
      <button
        type="button"
        className="btn google-btn"
        disabled={isBusy}
        onClick={handleGoogleLogin}
      >
        {isGoogleLoading ? (
          <>
            <Loader2 className="animate-spin" size={17} />
            Menyambungkan...
          </>
        ) : (
          <>
            {" "}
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
            Lanjut dengan Google
          </>
        )}
      </button>
      <div className="divider">atau pakai email</div>
      <form onSubmit={handleEmailSubmit}>
        <fieldset disabled={isBusy}>
          <label htmlFor="email">Email</label>
          <div className="auth-input">
            <Mail size={17} />
            <input
              required
              name="email"
              type="email"
              autoComplete="email"
              id="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setPendingEmail("");
                setSuccessMessage(null);
              }}
              placeholder="kamu@contoh.com"
            />
          </div>
          <label htmlFor="password">
            Kata sandi{" "}
            {mode === "register" && (
              <span className="muted font-normal">(min. 6 karakter)</span>
            )}
          </label>
          <div className="auth-input">
            <Lock size={17} />
            <input
              id="password"
              name="password"
              required
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              placeholder="Masukkan kata sandi"
            />
            <button
              type="button"
              className="icon-button"
              aria-label={
                showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"
              }
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          <button type="submit" className="btn primary">
            {isEmailLoading ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                Sebentar...
              </>
            ) : (
              <>
                {mode === "login" ? "Masuk" : "Buat akun"}{" "}
                <ArrowRight size={17} />
              </>
            )}
          </button>
        </fieldset>
      </form>
      <p className="switch-mode">
        {mode === "login" ? "Belum punya akun? " : "Sudah punya akun? "}
        <button
          className="text-action"
          type="button"
          disabled={isBusy}
          onClick={() =>
            handleModeChange(mode === "login" ? "register" : "login")
          }
        >
          {mode === "login" ? "Daftar" : "Masuk"}
        </button>
      </p>
      <Link className="btn light guest-link" href="/langsung">
        Pakai tanpa akun
      </Link>
      <p className="guest-note">
        Jadwal tamu cuma ada di perangkat ini, terpisah dari akun.
      </p>
    </div>
  );
}
export default function LoginPage() {
  return (
    <div className="access">
      <header className="topbar">
        <Link href="/">
          <Brand />
        </Link>
        <ThemeButton />
      </header>
      <main className="signin">
        <section className="login-art">
          <h2>
            Hari yang lebih
            <br />
            tertata.
          </h2>
          <Mascot scene="login" />
        </section>
        <section className="login-form">
          <Link className="text-action back-home" href="/">
            <ArrowLeft size={17} />
            Kembali ke jadwal
          </Link>
          <Suspense fallback={<p>Menyiapkan halaman masuk...</p>}>
            <LoginCard />
          </Suspense>
        </section>
      </main>
    </div>
  );
}
