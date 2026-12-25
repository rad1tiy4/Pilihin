"use client";

import { useEffect, useSyncExternalStore } from "react";
import { canOfferInstall, installedDisplay } from "@/lib/install";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type InstallSnapshot = {
  canPrompt: boolean;
  canOffer: boolean;
  isIos: boolean;
};

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let installedOverride = false;
const listeners = new Set<() => void>();
let initialized = false;

function emit() {
  for (const listener of listeners) listener();
}

function isIosDevice() {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (window.navigator.platform === "MacIntel" &&
      window.navigator.maxTouchPoints > 1)
  );
}

function ensureListeners() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    if (!canOfferInstall(window, installedOverride)) return;
    deferredPrompt = event as BeforeInstallPromptEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    installedOverride = true;
    emit();
  });
  window.matchMedia(installedDisplay).addEventListener("change", emit);
}

const serverSnapshot: InstallSnapshot = {
  canPrompt: false,
  canOffer: false,
  isIos: false,
};

let cachedSnapshot: InstallSnapshot = serverSnapshot;

function getSnapshot(): InstallSnapshot {
  ensureListeners();
  const canOffer = canOfferInstall(window, installedOverride);
  const nextCanPrompt = canOffer && Boolean(deferredPrompt);
  const nextIos = isIosDevice();
  if (
    cachedSnapshot.canPrompt !== nextCanPrompt ||
    cachedSnapshot.canOffer !== canOffer ||
    cachedSnapshot.isIos !== nextIos
  ) {
    cachedSnapshot = {
      canPrompt: nextCanPrompt,
      canOffer,
      isIos: nextIos,
    };
  }
  return cachedSnapshot;
}

function subscribe(listener: () => void) {
  ensureListeners();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useInstallApp() {
  const snapshot = useSyncExternalStore(
    subscribe,
    getSnapshot,
    () => serverSnapshot,
  );

  async function promptInstall(): Promise<
    "accepted" | "dismissed" | "unavailable"
  > {
    if (!deferredPrompt || !canOfferInstall(window, installedOverride)) {
      return "unavailable";
    }
    const promptEvent = deferredPrompt;
    deferredPrompt = null;
    emit();
    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      if (outcome === "accepted") {
        installedOverride = true;
        emit();
      }
      return outcome;
    } catch {
      return "dismissed";
    }
  }

  return { ...snapshot, promptInstall };
}

export function DownloadLink() {
  const { canOffer } = useInstallApp();
  if (!canOffer) return null;
  return (
    <a
      href="https://pilihin-download.raditiaradtia853.workers.dev"
      target="_blank"
      rel="noopener noreferrer"
      className="btn light"
    >
      Unduh APK atau EXE
    </a>
  );
}

export function PwaRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const register = () => {
      void navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .catch(() => {});
    };
    if (document.readyState === "complete") {
      register();
      return;
    }
    window.addEventListener("load", register, { once: true });
    return () => window.removeEventListener("load", register);
  }, []);
  return null;
}
