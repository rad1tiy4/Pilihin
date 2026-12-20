"use client";
import { Moon, Sun } from "lucide-react";

export function Brand() {
  return (
    <span className="brand">
      <svg width="36" height="36" viewBox="0 0 40 40" aria-hidden="true">
        <g fill="currentColor">
          {[0, 60, 120, 180, 240, 300].map((angle) => (
            <path
              key={angle}
              transform={`rotate(${angle} 20 20)`}
              d="M20 16C16 13 14 10 15 6C16 2 20 1 23 3C27 6 25 11 20 16Z"
            />
          ))}
        </g>
        <circle cx="20" cy="20" r="3" fill="#ffcbab" />
      </svg>
      Pilihin
    </span>
  );
}

export function ThemeButton() {
  return (
    <button
      type="button"
      aria-label="Ganti tema"
      title="Ganti tema"
      className="icon-button"
      onClick={() => {
        const dark = document.documentElement.classList.toggle("dark");
        try {
          localStorage.setItem("pilihin-theme", dark ? "dark" : "light");
        } catch {}
      }}
    >
      <Moon className="dark:hidden" size={21} />
      <Sun className="hidden dark:block" size={21} />
    </button>
  );
}
