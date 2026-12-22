import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import sharp from "sharp";
import { width, height, palette, intro, frameMs } from "../scripts/piko.mjs";
import { agenda, complete, login, idle, settle } from "../scripts/piko-scenes.mjs";

const opening = intro.map(frame => [frameMs, frame]);
const assets = [
  ["public/piko-idle.svg", agenda],
  ["public/piko-masuk.svg", login],
  ["public/piko-selesai.svg", complete],
  ["download-site/public/piko-sapa.svg", idle, [...opening, ...settle]],
];

for (const [path, poses, entry = []] of assets) {
  test(`${path} loops only its own poses and keeps the reduced-motion still`, async () => {
    const svg = readFileSync(new URL("../" + path, import.meta.url), "utf8");
    const total = frames => frames.reduce((ms, [hold]) => ms + hold, 0);
    const delay = entry.length ? ` ${total(entry)}ms` : "";
    assert.ok(svg.includes(`cycle ${total(poses)}ms infinite step-end${delay}`));
    assert.ok(svg.includes("prefers-reduced-motion: no-preference"));
    assert.ok(svg.includes("svg:not(:target)"));
    const cycle = svg.match(/@keyframes cycle (.+)/)[1];
    const offsets = [...cycle.matchAll(/translateX\((-?\d+)px\)/g)].map(m => Math.abs(Number(m[1])));
    assert.deepEqual(offsets, [...poses.map((_, i) => width * (entry.length + i)), width * entry.length]);

    // Compare the actual embedded sprite pixels, independently of PNG compression.
    const png = Buffer.from(svg.match(/base64,([^"]+)/)[1], "base64");
    const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const frames = [...entry, ...poses];
    assert.equal(info.width, frames.length * width);
    assert.equal(info.height, height);
    let offset = 0;
    for (let row = 0; row < height; row++) {
      for (const [, pixels] of frames) {
        for (const pixel of pixels[row]) {
          const expected = pixel === "." ? 0 : parseInt(palette[pixel] + "ff", 16);
          assert.equal(data.readUInt32BE(offset), expected);
          offset += 4;
        }
      }
    }
  });
}
