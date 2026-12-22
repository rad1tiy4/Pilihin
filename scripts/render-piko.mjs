// Run "node scripts/render-piko.mjs" to regenerate the assets. All platforms
// share one 24-frame PNG. SVG embeds it so it also plays offline in an <img>.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { height, width, palette, intro, idle, start, frameMs } from "./piko.mjs";

const root = file => new URL("../" + file, import.meta.url);
const android = "android-app/app/src/main/res";
const sheetFile = android + "/drawable-nodpi/piko.png";
const copies = ["public", "desktop-app/ui", "download-site/public"];
const check = process.argv.includes("--check");

function emit(file, content) {
  if (check) assert.equal(readFileSync(root(file), "utf8").replaceAll("\r\n", "\n"), content, file);
  else writeFileSync(root(file), content);
}

async function sheet(frames, file) {
  if (check) {
    if (file) return readFileSync(root(file));
    const src = readFileSync(root("public/piko-idle.svg"), "utf8");
    return Buffer.from(src.match(/base64,([^"]+)/)[1], "base64");
  }
  const { default: sharp } = await import("sharp");
  const colors = Object.fromEntries(Object.entries(palette).map(([key, rgb]) =>
    [key, [...Buffer.from(rgb, "hex"), 255]]));
  colors["."] = [0, 0, 0, 0];
  const pixels = [];
  for (let y = 0; y < height; y++) {
    for (const frame of frames) {
      for (const symbol of frame[y]) pixels.push(...colors[symbol]);
    }
  }
  const png = await sharp(Buffer.from(pixels), {
    raw: { width: width * frames.length, height, channels: 4 },
  }).png().toBuffer();
  if (file) {
    mkdirSync(new URL(".", root(file)), { recursive: true });
    writeFileSync(root(file), png);
  }
  return png;
}

function svg(png, times, timing, rest) {
  assert.equal(png.readUInt32BE(16), times.length * width);
  assert.equal(png.readUInt32BE(20), height);
  const frames = times.map((t,i) => `${+t.toFixed(4)}%{transform:translateX(${-width*i}px)}`);
  return `<!-- Generated with node scripts/render-piko.mjs -->
<svg xmlns="http://www.w3.org/2000/svg" id="still" viewBox="0 0 ${width} ${height}" width="360" height="290" overflow="hidden">
<title>Piko menyapa kamu</title>
<style>
  image { image-rendering:pixelated; transform:translateX(${-width*rest}px) }
  @keyframes piko { ${frames.join(" ")} 100%{transform:translateX(${-width*rest}px)} }
  @media (prefers-reduced-motion: no-preference) {
    svg:not(:target) image { animation:piko ${timing} step-end both }
  }
</style>
<image width="${width*times.length}" height="${height}" href="data:image/png;base64,${png.toString("base64")}"/>
</svg>\n`;
}

const greeting = svg(await sheet(intro, sheetFile), intro.map((_,i) => i*100/intro.length),
  frameMs * intro.length + "ms", intro.length - 1);
for (const dir of copies) emit(dir + "/piko-sapa.svg", greeting);
emit("public/piko-idle.svg", svg(await sheet(idle.map(([,frame]) => frame)),
  idle.map(([time]) => time), "7200ms infinite", 0));

// The system launch icon needs a separate, circular-mask-safe still pose.
const paths = {};
for (const [y, row] of start.entries()) {
  for (const match of row.join("").matchAll(/([A-Za-z])\1*/g)) {
    const [run, color] = match;
    paths[color] = (paths[color] ?? "") + `M${match.index} ${y}h${run.length}v1h-${run.length}Z`;
  }
}
emit(android + "/drawable/piko_start.xml", `<!-- Generated with node scripts/render-piko.mjs -->
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="288dp" android:height="288dp" android:viewportWidth="46" android:viewportHeight="46">
  <group android:translateX="6" android:translateY="8">
${Object.entries(paths).map(([key,d]) => `    <path android:fillColor="#${palette[key]}" android:pathData="${d}"/>`).join("\n")}
  </group>
</vector>\n`);
