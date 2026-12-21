"use client";
import { Moon, Sun } from "lucide-react";

export function Brand() {
  return (
    <span className="brand">
      <svg width="34" height="34" viewBox="0 0 256 256" aria-hidden="true">
        <path
          fill="currentColor"
          fillRule="evenodd"
          d="M 50.1 42 A 12 12 0 0 1 58.6 21.5 L 197.4 21.5 A 12 12 0 0 1 205.9 42 L 136.5 111.4 A 12 12 0 0 1 119.5 111.4 Z M 87.6 49.5 A 4 4 0 0 1 90.5 42.7 L 165.5 42.7 A 4 4 0 0 1 168.4 49.5 L 130.8 87.1 A 4 4 0 0 1 125.2 87.1 Z"
        />
        <path
          fill="#ffcbab"
          d="M 119.5 144.6 A 12 12 0 0 1 136.5 144.6 L 205.9 214 A 12 12 0 0 1 197.4 234.5 L 58.6 234.5 A 12 12 0 0 1 50.1 214 Z"
        />
      </svg>
      TimeCraft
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
