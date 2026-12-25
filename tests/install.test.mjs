import test from "node:test";
import assert from "node:assert/strict";
import { canOfferInstall } from "../lib/install.ts";

const browser = {
  navigator: { userAgent: "Mozilla/5.0 (Linux; Android 14) Chrome/127 Mobile" },
  matchMedia: () => ({ matches: false }),
};

test("Offer installation in a browser until the appinstalled event", () => {
  assert.equal(canOfferInstall(browser, false), true);
  assert.equal(canOfferInstall(browser, true), false);
});

test("Hide installation in Android and Windows shells even in browser display mode", () => {
  for (const shell of [
    { TimeCraftNative: {} },
    { navigator: { userAgent: browser.navigator.userAgent + " TimeCraftApp/1.4" } },
    { __TIMECRAFT_DESKTOP__: { isDesktopApp: true } },
  ]) {
    assert.equal(canOfferInstall({ ...browser, ...shell }, false), false);
  }
});

test("Hide installation on the iOS home screen and in installed PWA windows", () => {
  const ios = { ...browser, navigator: { userAgent: "iPhone", standalone: true } };
  assert.equal(canOfferInstall(ios, false), false);
  for (const mode of ["standalone", "window-controls-overlay", "minimal-ui", "fullscreen"]) {
    const matchMedia = query => ({ matches: query.includes(`(display-mode: ${mode})`) });
    assert.equal(canOfferInstall({ ...browser, matchMedia }, false), false);
  }
});
