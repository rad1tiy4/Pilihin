// Piko at native resolution. Each character is one pixel. Front and back legs
// move independently of the shell, face and sprout so the feet stay planted.
export const width = 36;
export const height = 29;
export const frameMs = 85;
export const palette = {
  T: "0c7170", t: "1dc1b6", D: "0b565a", G: "478f49", g: "65b650",
  L: "ade17d", l: "88cb61", Y: "ffe44b", C: "fff0b6", c: "dbdc8c",
  E: "10343b", P: "f3a18b", M: "b35d55", W: "fffbe8", B: "5cc8f7",
  R: "e66260", F: "ffad8f", A: "ee9933", K: "995423", N: "66a3ab",
  H: "f35692", I: "ffb6d4", V: "ac3073", U: "a4fff4",
};

const shell = [
  "......TTTTT", ".....tttTTTT", "....ttttTTTT", "...tttttTTTT",
  "..TTTTTTTTTT", ".ttttTTTTTTT", ".ttttTTTTTTT", "tttttTTTTTTT",
  "tttttTTTTTTT", "TTTTTTTTTTTT", "TTTTTTTTTTTT", "TTTTTTTTTTTT",
  "tttTTTTTTTTT", "tttTTTTTTTTT", ".TTTTTTTTTTT", "..TTTTTTTTTT",
  "...DDDDDDDDD",
];
const face = [
  "..LLLLLLLLLLL", ".LLLLLLLLLLLLL", ...Array(7).fill("LLLLLLLLLLLLLLL"),
  ".LLLLLLLLLLLLL", "..LLLLLLLLLLL",
];
const sprout = ["..YYYY", ".YYYYY", "gYYYY", "g", "g", "g"];
const bent = ["....YYY", ".gYYYYY", "ggYYYY", "g", "g"];
const upright = ["..YY", "..YYY", ".YYYY", "gYYY", "g", "g", "g"];
const arm = ["..ll", ".LLLl", "LLLLG", "LLLG", "LLL"];
const relaxed = [".lll", "LLLL", "LLLL", "LLLL", ".LL."];
const waving = [
  ["...gg", "..gggg", ".ggggg", "ggggg", "gggg", "GGG", "GG"],
  [".....gg", "...gggg", ".gggggg", "gggggg", "gggg", "GG"],
  [".gg", "gggg", "gggg", "gggg", "gggg", "gggg", "GGG", "GG"],
];
const planted = ["GGG", "gggg", "gggg"];
const back = ["..gg", ".ggg", "ggg", "gg"];
const front = [".ggg", "gggg", "ggg", "gg"];

export function sprite({x = 0, y = 0, step, expression = "smile", droop = 0,
  leaf = false, wave, sweat, puff, marks = false, dash = false,
  breath = 0, gaze = [0, 0], arms = "normal", detail} = {}) {
  const pixels = Array.from({length: height}, () => Array(width).fill("."));
  function draw(left, top, rows) {
    for (const [i, row] of rows.entries()) {
      for (const [j, pixel] of [...row].entries()) {
        if (pixel === ".") continue;
        const px = x + left + j, py = y + top + i;
        if (!palette[pixel] || px < 0 || py < 0 || px >= width || py >= height)
          throw new Error(`Invalid pixel ${pixel} at ${px},${py}`);
        pixels[py][px] = pixel;
      }
    }
  }

  draw(6, 7 + Math.min(droop, 1) + breath, shell);
  draw(13, 17, ["gggggggggg", "GllllllllG", ...Array(5).fill("GCCCCCCCCG"), "GCCCCCCCcG"]);
  if (step === 0) {
    draw(10, 23, back);
    draw(20, 22, front);
  } else if (step === 1) {
    draw(13, 23, front);
    draw(19, 24, planted);
  } else if (step === 2) {
    draw(11, 23, planted);
    draw(21, 23, ["gg", "ggg", ".ggg", "..gg"]);
  } else {
    draw(12, 24, planted);
    draw(19, 24, planted);
  }

  if (wave !== undefined) {
    draw(25, [12, 15, 11][wave], waving[wave]);
    if (marks) draw(30, 8, [".YY", "...Y", "YY..Y", "..Y.Y", "..Y"]);
  } else if (step !== undefined) {
    if (step === 2) draw(23, 18, ["ggg", ".ggg", ".ggg", "..gg"]);
    else draw(23, 17, ["..ll", ".ggll", "ggggl", "gggg"]);
  } else if (arms !== "holding") {
    draw(22, 19 + breath, ["gggg", "glll", "glll", "glll", "ggg"]);
  }
  if (arms !== "holding") {
    const down = droop || arms === "relaxed";
    draw(9 + (step === 2 ? 3 : 0), (down ? 20 : 17) + breath, down ? relaxed : arm);
  }
  const top = 7 + droop + breath;
  const stem = leaf === "up" ? upright : leaf ? bent : sprout;
  draw(18, top - stem.length + 1, stem);
  draw(12, top, face);
  if (expression === "tired") {
    draw(15, top + 5, ["EEEE...EEEE", "...........", ".....M", "....MMM", "....MMM"]);
  } else if (expression === "smile") {
    draw(15, top + 3, [".EE.....EE", "E..E...E..E", "E..E...E..E"]);
    draw(14, top + 7, ["PP..MMMM..PP", ".....MM"]);
  } else if (expression === "blink") {
    draw(15, top + 5, ["EEEE...EEEE"]);
  } else {
    draw(17 + gaze[0], top + 3 + gaze[1], Array(4).fill("E.....E"));
    if (expression === "curious") draw(19, top + 7, ["MM", "MM"]);
    if (expression === "content") draw(17, top + 7, [".M..M", "..MM"]);
  }
  if (dash) draw(1, 20, ["WWWW", "....", ".WWW"]);
  if (sweat !== undefined) draw(12, top + sweat, [".B", "BBB", "BWB", ".B"]);
  if (puff === 1) draw(27, top + 7, [".W", "WWW", ".W"]);
  if (puff === 2) draw(29, top + 5, ["..WW", ".WWWW", "WWWWW", "..WW"]);
  detail?.(draw);
  return pixels;
}

const run = (x, y, step, dash = true) =>
  sprite({x, y, step, dash, expression: "alert", leaf: step === 0});
const pant = (droop, sweat, puff) =>
  sprite({expression: "tired", leaf: droop === 2, droop, sweat, puff});
const hi = (wave, marks = false, y = 0) => sprite({wave, marks, y, leaf: wave === 1});
export const still = hi(0, true);
export const start = run(0, 0, 0, false);
export const intro = [
  run(-5, 0, 0, false), run(-4, -1, 1, false), run(-3, -1, 2, false),
  run(-1, 0, 0), run(0, -1, 1), run(1, 0, 2), sprite({expression:"blink"}),
  pant(2, 0), pant(2, 1, 1), pant(1, 2, 2), pant(1, 3),
  pant(2, 3, 1), pant(2, 4, 2), pant(1, 5), sprite({expression:"alert"}),
  hi(1), hi(0, true, -1), hi(2, true), hi(1), hi(0, true), hi(2, true),
  hi(1), still, still,
];
