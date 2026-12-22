import Image from "next/image";

// Run before hydration so even the very first tap can skip the greeting.
// Only the web/PWA plays it. The Android and Windows shells use local frames.
export const splashInitScript = `
(() => {
  const root = document.documentElement;
  const key = "timecraft-splash-seen";
  if (navigator.userAgent.includes("TimeCraftApp") ||
      window.TimeCraftNative || window.__TIMECRAFT_DESKTOP__ ||
      matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  try {
    if (sessionStorage.getItem(key) === "piko") return;
  } catch { return; }

  root.dataset.splash = "1";
  let timer = setTimeout(dismiss, 4000);
  function dismiss() {
    clearTimeout(timer);
    document.removeEventListener("load", ready, true);
    document.removeEventListener("error", ready, true);
    document.removeEventListener("click", skip, true);
    document.removeEventListener("keydown", skip, true);
    root.dataset.splash = "leaving";
    try { sessionStorage.setItem(key, "piko"); } catch {}
    setTimeout(() => root.removeAttribute("data-splash"), 180);
  }
  function ready(event) {
    if (event.target.id !== "piko-intro") return;
    clearTimeout(timer);
    timer = setTimeout(dismiss, event.type === "load" ? 2040 : 0);
  }
  function skip(event) {
    if (event.key === "Escape" || event.key === "Tab" ||
        (event.type === "click" && event.target.closest(".tc-splash"))) dismiss();
  }
  document.addEventListener("load", ready, true);
  document.addEventListener("error", ready, true);
  document.addEventListener("click", skip, true);
  document.addEventListener("keydown", skip, true);
})();
`;

export function SplashIntro() {
  return (
    <button type="button" className="tc-splash" aria-label="Lewati sapaan Piko">
      <Image
        id="piko-intro"
        src="/piko-sapa.svg"
        width={360}
        height={290}
        alt=""
        unoptimized
      />
      <span>TimeCraft</span>
    </button>
  );
}
