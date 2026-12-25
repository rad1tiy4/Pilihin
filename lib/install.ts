export const installedDisplay =
  "(display-mode: standalone), (display-mode: minimal-ui), (display-mode: window-controls-overlay), (display-mode: fullscreen)";

// Android WebView and Tauri can both report the regular browser display mode.
export function canOfferInstall(host: Window, installed: boolean) {
  const nav = host.navigator as Navigator & { standalone?: boolean };
  return !(
    installed ||
    host.TimeCraftNative ||
    host.__TIMECRAFT_DESKTOP__ ||
    nav.userAgent.includes("TimeCraftApp") ||
    nav.standalone ||
    host.matchMedia(installedDisplay).matches
  );
}
