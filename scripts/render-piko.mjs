// Run "node scripts/render-piko.mjs" to regenerate the assets. All platforms
// share one greeting + idle PNG. SVG embeds it for offline playback in an <img>.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { height, width, palette, intro, start, frameMs } from "./piko.mjs";
import { agenda, complete, login, settle, idle } from "./piko-scenes.mjs";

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
    if (file === sheetFile) return readFileSync(root(file));
    const src = readFileSync(root(file), "utf8");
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
  if (file === sheetFile) {
    mkdirSync(new URL(".", root(file)), { recursive: true });
    writeFileSync(root(file), png);
  }
  return png;
}

function svg(png, count, rest, title, rules, animation) {
  assert.equal(png.readUInt32BE(16), count * width);
  assert.equal(png.readUInt32BE(20), height);
  return `<!-- Generated with node scripts/render-piko.mjs -->
<svg xmlns="http://www.w3.org/2000/svg" id="still" viewBox="0 0 ${width} ${height}" width="360" height="290" overflow="hidden">
<title>${title}</title>
<style>
  image { image-rendering:pixelated; transform:translateX(${-width*rest}px) }
  ${rules}
  @media (prefers-reduced-motion: no-preference) {
    svg:not(:target) image { animation:${animation} }
  }
</style>
<image width="${width*count}" height="${height}" href="data:image/png;base64,${png.toString("base64")}"/>
</svg>\n`;
}

function sequence(name, poses, offset = 0, last = offset) {
  const duration = poses.reduce((ms, [hold]) => ms + hold, 0);
  let elapsed = 0;
  const at = index => `${+(100 * elapsed / duration).toFixed(4)}%{transform:translateX(${-width * index}px)}`;
  const frames = poses.map(([hold], i) => {
    const key = at(offset + i);
    elapsed += hold;
    return key;
  });
  return { duration, css: `@keyframes ${name} { ${frames.join(" ")} ${at(last)} }` };
}

const opening = intro.map(frame => [frameMs, frame]);
const entrance = [...opening, ...settle];
const timeline = [...entrance, ...idle];
emit(android + "/values/piko.xml", `<!-- Generated with node scripts/render-piko.mjs -->
<resources>
    <integer name="piko_greeting_count">${opening.length}</integer>
    <integer name="piko_loop_start">${entrance.length}</integer>
    <integer-array name="piko_frame_ms">
${timeline.map(([ms]) => `        <item>${ms}</item>`).join("\n")}
    </integer-array>
</resources>
`);

// Play the entrance just once. The loop has no backwards
// fill so it cannot cover the entrance during its start delay.
async function loop(file, title, poses, still, entrance = []) {
  const frames = [...entrance, ...poses].map(([, frame]) => frame);
  const cycle = sequence("cycle", poses, entrance.length);
  let css = cycle.css;
  let animation = `cycle ${cycle.duration}ms infinite step-end`;
  if (entrance.length) {
    const first = sequence("enter", entrance, 0, entrance.length);
    css = first.css + "\n  " + css;
    animation = `enter ${first.duration}ms step-end forwards, ${animation} ${first.duration}ms`;
  }
  const content = svg(await sheet(frames, file), frames.length, still, title, css, animation);
  if (file === sheetFile) {
    for (const dir of copies) emit(dir + "/piko-sapa.svg", content);
  } else emit(file, content);
}
await loop("public/piko-idle.svg", "Piko mencatat rencana", agenda, 14);
await loop("public/piko-selesai.svg", "Piko merayakan kegiatan yang selesai", complete, 5);
await loop("public/piko-masuk.svg", "Piko dan kupu-kupu", login, 12);
await loop(sheetFile, "Piko menyapa kamu", idle, intro.length - 1, entrance);

// Android's system splash animates vector groups before our first draw.
// Keep the running feet separate so they can swing about their hips.
const layers = { body: {}, rear: {}, front: {} };
for (const [y, row] of start.entries()) {
  for (const match of row.join("").matchAll(/([A-Za-z])\1*/g)) {
    const [run, color] = match;
    const foot = color === "g" && y >= 22;
    const paths = foot ? (match.index < 16 ? layers.rear : layers.front) : layers.body;
    paths[color] = (paths[color] ?? "") + `M${match.index} ${y}h${run.length}v1h-${run.length}Z`;
  }
}
const pathsFor = layer => Object.entries(layer).map(([key,d]) =>
  `      <path android:fillColor="#${palette[key]}" android:pathData="${d}"/>`).join("\n");
emit(android + "/drawable/piko_start.xml", `<!-- Generated with node scripts/render-piko.mjs -->
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="288dp" android:height="288dp" android:viewportWidth="46" android:viewportHeight="46">
  <group android:name="stride" android:translateX="6" android:translateY="8">
    <group android:name="rear" android:pivotX="14" android:pivotY="23">
${pathsFor(layers.rear)}
    </group>
    <group android:name="front" android:pivotX="21" android:pivotY="23">
${pathsFor(layers.front)}
    </group>
    <group>
${pathsFor(layers.body)}
    </group>
  </group>
</vector>\n`);
