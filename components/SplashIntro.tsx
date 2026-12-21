"use client";

import { useEffect, useState } from "react";
import { Mascot } from "@/components/Mascot";

type SplashPhase = "active" | "leaving" | "done";

/**
 * Animasi pembuka singkat maskot Piko saat membuka TimeCraft di Web / PWA.
 * Otomatis dilewati di APK Android & aplikasi Desktop Rust karena keduanya
 * sudah menjalankan splash animasi Piko lokal (0ms) sebelum web termuat.
 */
export function SplashIntro() {
  const [phase, setPhase] = useState<SplashPhase>("active");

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
    }, 1250);

    const doneTimer = window.setTimeout(() => {
      try {
        sessionStorage.setItem("timecraft-splash-seen", "1");
      } catch {}
      root.removeAttribute("data-splash");
      setPhase("done");
    }, 1660);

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
    }, 320);
  }

  if (phase === "done") return null;

  return (
    <div
      className={`splash-screen${phase === "leaving" ? " is-leaving" : ""}`}
      role="presentation"
      aria-hidden="true"
      onClick={dismissNow}
    >
      <div className="splash-orb splash-orb-a" />
      <div className="splash-orb splash-orb-b" />

      <div className="splash-card">
        <div className="splash-halo" />
        <div className="splash-mascot-stage">
          <Mascot className="splash-mascot" align="center" />
        </div>

        <div className="splash-brand-row">
          <svg
            width="30"
            height="30"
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

        <p className="splash-tagline">Menata harimu dengan tenang...</p>

        <div className="splash-bar" aria-hidden="true">
          <span className="splash-bar-fill" />
        </div>
      </div>
    </div>
  );
}
