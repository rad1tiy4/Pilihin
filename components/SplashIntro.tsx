"use client";

import { useEffect, useState } from "react";

type SplashPhase = "active" | "leaving" | "done";

function greetingByHour(): string {
  if (typeof window === "undefined") return "Halo! 👋";
  const h = new Date().getHours();
  if (h >= 4 && h <= 10) return "Halo! Pagi! 👋";
  if (h >= 11 && h <= 14) return "Hai! Siang! 👋";
  if (h >= 15 && h <= 18) return "Halo! Sore! 👋";
  return "Hai! Santai dulu! 👋";
}

/**
 * Animasi pembuka khusus Web / PWA: Piko tampak depan muncul mengintip dari balik
 * panel kaca, melompat datang, melambai tangan kanan, dan menyapa sesuai jam.
 * Otomatis dilewati di APK Android & Desktop Rust (masing-masing punya splash native Rust 0ms).
 */
export function SplashIntro() {
  const [phase, setPhase] = useState<SplashPhase>("active");
  const [greeting] = useState<string>(greetingByHour);

  useEffect(() => {
    const root = document.documentElement;
    const isNativeShell =
      Boolean(window.TimeCraftNative) ||
      Boolean(window.__TIMECRAFT_DESKTOP__) ||
      navigator.userAgent.includes("TimeCraftApp");

    const shouldPlay = !isNativeShell && root.getAttribute("data-splash") === "1";

    if (!shouldPlay) {
      root.removeAttribute("data-splash");
      const unmountTimer = window.setTimeout(() => setPhase("done"), 0);
      return () => window.clearTimeout(unmountTimer);
    }

    const leaveTimer = window.setTimeout(() => {
      setPhase("leaving");
    }, 1550);

    const doneTimer = window.setTimeout(() => {
      try {
        sessionStorage.setItem("timecraft-splash-seen", "1");
      } catch {}
      root.removeAttribute("data-splash");
      setPhase("done");
    }, 1920);

    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  function dismissNow() {
    if (phase !== "active") return;
    setPhase("leaving");
    window.setTimeout(() => {
      try {
        sessionStorage.setItem("timecraft-splash-seen", "1");
      } catch {}
      document.documentElement.removeAttribute("data-splash");
      setPhase("done");
    }, 280);
  }

  if (phase === "done") return null;

  return (
    <div
      className={`splash-screen${phase === "leaving" ? " is-leaving" : ""}`}
      role="presentation"
      aria-hidden="true"
      onClick={dismissNow}
    >
      <div className="splash-card">
        <div className="splash-greet-stage">
          <div className="splash-bubble" aria-hidden="true">
            <span>{greeting}</span>
          </div>

          <div className="splash-window">
            <svg
              className="piko-arrive-svg"
              viewBox="0 0 260 220"
              fill="none"
              stroke="#244248"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="3.5"
            >
              <defs>
                <linearGradient id="sp-face" x1="130" y1="54" x2="130" y2="188" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#e2f7c9" />
                  <stop offset="1" stopColor="#9cd387" />
                </linearGradient>
                <linearGradient id="sp-shell" x1="72" y1="120" x2="188" y2="212" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#9ae2cb" />
                  <stop offset="1" stopColor="#5aaea0" />
                </linearGradient>
              </defs>

              {/* Sparkles pop saat Piko melompat */}
              <path
                className="sp-spark sp-spark-a"
                d="m48 64 2.5 6.5 6.5 2.5-6.5 2.5-2.5 6.5-2.5-6.5-6.5-2.5 6.5-2.5 2.5-6.5Z"
                fill="#ffedb8"
                stroke="none"
              />
              <path
                className="sp-spark sp-spark-b"
                d="m214 54 2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5Z"
                fill="#ffffff"
                stroke="none"
              />
              <circle className="sp-spark sp-spark-c" cx="62" cy="112" r="4" fill="#ffcbab" stroke="none" />

              {/* Piko tampak depan baru datang & melambai */}
              <g className="sp-piko-body">
                {/* Cangkang pastel di belakang bahu */}
                <path
                  d="M62 188c2-42 30-70 68-70s66 28 68 70c1 14-10 24-26 24H88c-16 0-27-10-26-24Z"
                  fill="url(#sp-shell)"
                  strokeWidth="4"
                />
                {/* Pita kalender kecil di dada */}
                <rect x="108" y="156" width="44" height="36" rx="10" fill="#fff9e7" stroke="#315e62" strokeWidth="3" />
                <path d="M108 166c0-5.5 4.5-10 10-10h24c5.5 0 10 4.5 10 10v3h-44Z" fill="#f28c70" stroke="none" />
                <rect x="116" y="175" width="11" height="8" rx="3" fill="#a2d6b5" stroke="none" />
                <rect x="132" y="175" width="11" height="8" rx="3" fill="#f6c56e" stroke="none" />

                {/* Tangan kiri mungil bertumpu di tepi */}
                <path
                  d="M72 172c-12 2-20 11-17 20 3 8 15 10 25 4l8-11Z"
                  fill="#a8db92"
                />

                {/* Tangan kanan terangkat tinggi melambai menyapa */}
                <g className="sp-wave-arm">
                  <path
                    d="M180 156c16-12 29-26 35-42 5-12-5-22-16-17-10 5-19 18-27 33l-5 15Z"
                    fill="#b0e09a"
                  />
                  <path d="M199 109c3 3 5 7 5 11m-9-4c2 3 3 6 3 9" stroke="#76b57c" strokeWidth="2.3" />
                </g>

                {/* Kepala bulat tampak depan dengan antena daun */}
                <g className="sp-head">
                  <g className="sp-sprout">
                    <path d="M130 62c0-15 6-26 16-33" stroke="#4d8873" strokeWidth="4" />
                    <path d="M144 31c-2-12 8-19 20-13-2 12-9 18-20 13Z" fill="#f5be6b" />
                  </g>
                  <ellipse cx="130" cy="112" rx="58" ry="49" fill="url(#sp-face)" strokeWidth="4" />
                  {/* Sirip pipi kanan kiri */}
                  <path d="M72 114c-8-3-14 0-15 6 5 5 11 5 17 2" fill="#c7e9a7" strokeWidth="2.6" />
                  <path d="M188 114c8-3 14 0 15 6-5 5-11 5-17 2" fill="#c7e9a7" strokeWidth="2.6" />

                  {/* Pipi merona */}
                  <ellipse cx="95" cy="122" rx="9" ry="5" fill="#f08c79" opacity="0.88" stroke="none" />
                  <ellipse cx="165" cy="122" rx="9" ry="5" fill="#f08c79" opacity="0.88" stroke="none" />

                  {/* Mata berbinar (transisi ke mata melengkung senang ^ ^) */}
                  <g className="sp-eyes-open" stroke="none">
                    <ellipse cx="108" cy="107" rx="7.2" ry="9.5" fill="#244248" />
                    <ellipse cx="152" cy="107" rx="7.2" ry="9.5" fill="#244248" />
                    <circle cx="105.5" cy="103.5" r="2.7" fill="#fffdf1" />
                    <circle cx="149.5" cy="103.5" r="2.7" fill="#fffdf1" />
                    <circle cx="110.5" cy="110.5" r="1.2" fill="#fffdf1" opacity="0.78" />
                    <circle cx="154.5" cy="110.5" r="1.2" fill="#fffdf1" opacity="0.78" />
                  </g>
                  <g className="sp-eyes-happy" stroke="#244248" strokeWidth="4" fill="none">
                    <path d="M99 109c4-8 14-8 18 0" />
                    <path d="M143 109c4-8 14-8 18 0" />
                  </g>

                  {/* Senyum ceria */}
                  <path d="M119 125c4 8 18 8 22 0" strokeWidth="3.2" />
                </g>
              </g>
            </svg>
            <div className="splash-ledge" />
          </div>
        </div>

        <div className="splash-brand-row">
          <svg
            width="28"
            height="28"
            viewBox="0 0 64 64"
            fill="none"
            aria-hidden="true"
          >
            <rect width="64" height="64" rx="16" fill="#226C79" />
            <path
              d="M21 15H43L35.4 28.4C34.2 30.5 34.2 33.5 35.4 35.6L43 49H21L28.6 35.6C29.8 33.5 29.8 30.5 28.6 28.4L21 15Z"
              fill="#FFFFFF"
            />
            <path d="M27.6 19.5H36.4L32 27.2L27.6 19.5Z" fill="#226C79" />
            <path d="M25.6 45.5L32 35.8L38.4 45.5H25.6Z" fill="#D97746" />
          </svg>
          <span>TimeCraft</span>
        </div>
      </div>
    </div>
  );
}
