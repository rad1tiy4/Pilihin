"use client";

import { useEffect, useState } from "react";

type SplashPhase = "active" | "leaving" | "done";

const DIAL_TICKS = Array.from({ length: 12 }, (_, i) => i);

/**
 * Animasi pembuka editorial berbasis simbol resmi TimeCraft ("Jam Pasir Waktu")
 * khusus Web / PWA (otomatis dilewati di APK Android & Desktop Tauri karena
 * masing-masing sudah menjalankan splash native 0ms).
 *
 * Koreografi:
 * 1. Dial 12-tick presisi muncul + 4 blok jadwal acak melayang.
 * 2. Corong atas jam pasir turun; keempat blok tersedot ke leher jam pasir
 *    dan mengalir sebagai pasir peach mengisi ruang bawah dari bawah ke atas.
 * 3. Ring presisi mengunci 360°, simbol meluncur ke kiri membuka wordmark
 *    "TimeCraft" + garis peach + penanda tanggal ringkas monospace.
 * 4. Layar solid terangkat mulus ke atas (tanpa alpha ghosting).
 */
export function SplashIntro() {
  const [phase, setPhase] = useState<SplashPhase>("active");
  const [dateStamp, setDateStamp] = useState("TIMECRAFT");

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

    const labelTimer = window.setTimeout(() => {
      try {
        const formatted = new Intl.DateTimeFormat("id-ID", {
          weekday: "short",
          day: "2-digit",
          month: "short",
        })
          .format(new Date())
          .toUpperCase()
          .replace(/\./g, "")
          .replace(",", " ·");
        setDateStamp(formatted);
      } catch {}
    }, 0);

    const leaveTimer = window.setTimeout(() => {
      setPhase("leaving");
    }, 1820);

    const doneTimer = window.setTimeout(() => {
      try {
        sessionStorage.setItem("timecraft-splash-seen", "1");
      } catch {}
      root.removeAttribute("data-splash");
      setPhase("done");
    }, 2280);

    return () => {
      window.clearTimeout(labelTimer);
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
    }, 420);
  }

  if (phase === "done") return null;

  return (
    <div
      className={`tc-splash${phase === "leaving" ? " is-leaving" : ""}`}
      role="presentation"
      aria-hidden="true"
      onClick={dismissNow}
    >
      <div className="tc-splash-stage">
        {/* Dial presisi 12-tick + ring sapu 360° */}
        <svg
          className="tc-splash-dial"
          viewBox="0 0 220 220"
          fill="none"
          aria-hidden="true"
        >
          {DIAL_TICKS.map((i) => {
            const angle = (i * 30 * Math.PI) / 180 - Math.PI / 2;
            const isCardinal = i % 3 === 0;
            const rOuter = 96;
            const rInner = isCardinal ? 85 : 90;
            const x1 = 110 + Math.cos(angle) * rInner;
            const y1 = 110 + Math.sin(angle) * rInner;
            const x2 = 110 + Math.cos(angle) * rOuter;
            const y2 = 110 + Math.sin(angle) * rOuter;
            return (
              <line
                key={i}
                className="tc-dial-tick"
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="#9FE1DF"
                strokeWidth={isCardinal ? "1.8" : "1.3"}
                strokeLinecap="round"
                style={{
                  opacity: isCardinal ? 0.55 : 0.28,
                  animationDelay: `${i * 22}ms`,
                }}
              />
            );
          })}
          <circle
            className="tc-dial-ring"
            cx="110"
            cy="110"
            r="80"
            stroke="#FFCBAB"
            strokeWidth="1.75"
            strokeLinecap="round"
            pathLength="100"
            transform="rotate(-90 110 110)"
          />
          <circle
            className="tc-dial-shock"
            cx="110"
            cy="110"
            r="46"
            stroke="#FFCBAB"
            strokeWidth="1.5"
          />
        </svg>

        {/* Empat blok jadwal acak yang tersedot masuk ke jam pasir */}
        <span className="tc-loose-tile tc-tile-1" />
        <span className="tc-loose-tile tc-tile-2" />
        <span className="tc-loose-tile tc-tile-3" />
        <span className="tc-loose-tile tc-tile-4" />

        {/* Aliran pasir peach tipis di leher jam pasir */}
        <div className="tc-sand-stream">
          <span className="tc-sand-line" />
          <span className="tc-sand-grain tc-grain-1" />
          <span className="tc-sand-grain tc-grain-2" />
          <span className="tc-sand-grain tc-grain-3" />
        </div>

        {/* Horizontal lockup: simbol Jam Pasir Waktu + Wordmark TimeCraft */}
        <div className="tc-lockup">
          <svg
            className="tc-symbol"
            viewBox="0 0 256 256"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <clipPath id="tc-bot-fill-clip">
                <rect
                  className="tc-fill-mask"
                  x="40"
                  y="138"
                  width="176"
                  height="104"
                />
              </clipPath>
            </defs>

            {/* Corong atas resmi TimeCraft */}
            <path
              className="tc-funnel-top"
              d="M 49.9 41.5 A 12 12 0 0 1 58.4 21 L 197.6 21 A 12 12 0 0 1 206.1 41.5 L 136.5 111.1 A 12 12 0 0 1 119.5 111.1 Z M 93.7 51.6 A 4 4 0 0 1 96.5 44.8 L 159.5 44.8 A 4 4 0 0 1 162.3 51.6 L 130.8 83.1 A 4 4 0 0 1 125.2 83.1 Z"
              fill="#FFFFFF"
              fillRule="evenodd"
            />

            {/* Wireframe ruang bawah */}
            <path
              className="tc-chamber-outline"
              d="M 119.5 144.9 A 12 12 0 0 1 136.5 144.9 L 206.1 214.5 A 12 12 0 0 1 197.6 235 L 58.4 235 A 12 12 0 0 1 49.9 214.5 Z"
              stroke="#FFCBAB"
              strokeWidth="4.5"
              fill="none"
            />

            {/* Isi ruang bawah naik dari dasar ke puncak */}
            <path
              d="M 119.5 144.9 A 12 12 0 0 1 136.5 144.9 L 206.1 214.5 A 12 12 0 0 1 197.6 235 L 58.4 235 A 12 12 0 0 1 49.9 214.5 Z"
              fill="#FFCBAB"
              clipPath="url(#tc-bot-fill-clip)"
            />
          </svg>

          <div className="tc-wordmark-wrap">
            <span className="tc-wordmark">TimeCraft</span>
            <span className="tc-rule" />
            <span className="tc-date-stamp" suppressHydrationWarning>
              {dateStamp}
            </span>
          </div>
        </div>
      </div>
      <span className="tc-curtain-rim" />
    </div>
  );
}
