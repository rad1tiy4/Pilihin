"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

export function SplashIntro() {
  const [phase, setPhase] = useState<"loading" | "playing" | "leaving" | "done">("loading");

  useEffect(() => {
    const root = document.documentElement;
    if (!root.hasAttribute("data-splash") || phase === "done") return;

    const skip = (event: KeyboardEvent) => {
      if (event.key === "Escape" || event.key === "Tab") setPhase("leaving");
    };
    // The web intro runs once per tab. Native windows play their own local copy.
    const timeout = window.setTimeout(() => {
      if (phase === "playing") {
        setPhase("leaving");
        return;
      }
      root.removeAttribute("data-splash");
      try {
        sessionStorage.setItem("timecraft-splash-seen", "piko");
      } catch {}
      setPhase("done");
    }, phase === "loading" ? 1800 : phase === "playing" ? 2040 : 180);

    window.addEventListener("keydown", skip);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("keydown", skip);
    };
  }, [phase]);

  if (phase === "done") return null;

  return (
    <button
      type="button"
      className="tc-splash"
      aria-label="Lewati sapaan Piko"
      data-phase={phase}
      onClick={() => setPhase("leaving")}
    >
      <Image
        src="/piko-sapa.svg"
        width={360}
        height={290}
        alt=""
        loading="eager"
        unoptimized
        onLoad={() => {
          if (document.documentElement.hasAttribute("data-splash")) {
            setPhase(current => current === "loading" ? "playing" : current);
          }
        }}
        onError={() => setPhase("leaving")}
      />
      <span>TimeCraft</span>
    </button>
  );
}
