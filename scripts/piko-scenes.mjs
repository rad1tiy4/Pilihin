import { sprite } from "./piko.mjs";

// Each entry holds a hand-drawn pose for the specified number of milliseconds.
const spark = [".Y.", "YWY", ".Y."];
const glint = ["..W..", "..Y..", "WYYYW", "..Y..", "..W.."];

// Piko follows the pencil tip, fills in two lines, and turns the page.
const notebook = [
  ".TTTTTTTTTTTT.", "TRRERRRERRRERT", "TFFWFFFWFFFWFT",
  "TWWWWWWWWWWWWT", "TWWWWWWWWWWWWT", "TWWWWWWWWWWWWT",
  "TWWWWWWWWWWWWT", "TWWWWWWWWWWWWT", ".TTTTTTTTTTTT.",
];
const pencil = [
  "......RR.", ".....FRRR", "....YYFR.", "...YYYA..", "..YYYA...",
  ".YYYA....", ".CCA.....", "EC.......",
];
const tilted = [
  "........RR", "......AAFRR", "....AAYYAFR", "..KAYYAA",
  ".WCYAA", "ECKA",
];

function jot(line, column, expression = "alert", {breath = 0, leaf, shine, turn = 0} = {}) {
  const raised = line === 2;
  return sprite({
    expression, leaf, breath, arms: "holding",
    gaze: raised ? [0, 0] : [column < 3 ? -1 : 0, 1],
    detail(draw) {
      const top = 17 + breath;
      draw(12, top, notebook);
      for (let row = 0; row < 2; row++) {
        if (line < row) continue;
        draw(14, top + 4 + row * 2, ["R." + "N".repeat(line > row ? 6 : column)]);
      }
      if (turn) {
        // Fold the filled page away from the lower right corner.
        const paper = ["W".repeat(turn - 1) + "c"];
        for (let i = 0; i < 5; i++) draw(25 - turn, top + 3 + i, paper);
      }
      draw(10, top + 3, [".lll", "LLLL", "LLLG", "LLG"]);
      const px = raised ? 25 : 16 + column;
      const py = top + (raised ? 2 : 4 + line * 2);
      if (raised) {
        draw(23, top + 1, ["..ggg", ".gggg", "gggg", "ggg", "GG"]);
        draw(px, py - 7, pencil);
        draw(px + 3, py - 4, [".lll", "LLLL", "LLLG", ".GG"]);
      } else {
        draw(23, top + 3, ["gggg", "gggg", "ggg", "GG"]);
        draw(px, py - 5, tilted);
        draw(px + 5, py - 2, [".lll", "LLLL", "LLLG", "GGG."]);
      }
      if (shine === 1) draw(28, 7, spark);
      if (shine === 2) {
        draw(27, 5, glint);
        draw(32, 10, spark);
      }
    },
  });
}

export const agenda = [
  [420, jot(0, 0)], [130, jot(0, 1)], [120, jot(0, 3)],
  [110, jot(0, 4, "alert", {leaf: true})], [320, jot(0, 6)],
  [120, jot(0, 5, "blink")], [240, jot(1, 0)],
  [130, jot(1, 2)], [120, jot(1, 3)], [110, jot(1, 5)],
  [350, jot(1, 6, "alert", {leaf: true})], [130, jot(1, 6, "blink")],
  [210, jot(2, 0, "content")],
  [180, jot(2, 0, "smile", {breath: -1, shine: 1})],
  [370, jot(2, 0, "smile", {leaf: "up", shine: 2})],
  [240, jot(2, 0, "smile", {shine: 1})], [560, jot(2, 0, "smile")],
  [470, jot(2, 0, "content", {breath: -1})], [340, jot(2, 0, "content")],
  [130, jot(2, 0, "blink", {turn: 3})], [120, jot(2, 0, "alert", {turn: 7})],
  [180, jot(2, 0, "alert", {turn: 11})],
];

// Celebrate only when all of the selected day's activities are done.
const cup = [
  "...AAAAAAAAA...", "KAAWYYYYYYYAAAK", "A..YWYYYYYYA..A",
  ".AAAYYYYYYAAKA.", "....AYYYYAK....", "......YAK......",
  ".....AYYAK.....", "....KKKKKKK....", "....KAYYYAK....",
];
function prize(lift, y, burst, expression = "smile") {
  return sprite({
    y, expression, arms: "holding", leaf: y < 0 || lift === 0,
    detail(draw) {
      draw(12, 18 - lift, cup);
      draw(10, 20 - lift, [".lll", "LLLL", "LLLG", ".GGG"]);
      draw(24, 20 - lift, ["ggg.", "glll", "glll", "GGG."]);
      if (burst) {
        draw(6 - burst, 8 - burst, burst === 2 ? glint : spark);
        draw(27 + burst, 6 + burst, burst === 2 ? glint : spark);
        draw(8, 3 + burst, ["RR", ".R"]);
        draw(30, 19 - burst, ["U", "UU"]);
        draw(4, 14 + burst, ["B", "B"]);
      }
    },
  });
}
export const complete = [
  [140, prize(0, 0, 0, "blink")], [120, prize(1, -1, 1)],
  [210, prize(2, -2, 2)], [110, prize(2, -1, 2)], [160, prize(1, 0, 1)],
  [460, prize(2, 0, 2)], [320, prize(2, 0, 1)], [640, prize(1, 0, 0)],
  [570, prize(0, 0, 0, "content")], [140, prize(0, 0, 0, "blink")],
  [750, prize(1, 0, 0, "content")], [570, prize(0, 0, 0, "content")],
  [550, prize(1, 0, 0)], [520, prize(0, 0, 0)],
];

// A tiny butterfly lands on the sprout, bends it and flutters away.
const wings = [
  ["II...II", "IHHVHHI", ".HHVHH.", ".IHVHI.", ".H.V.H."],
  ["..I.I..", "..HVH..", "..HVH..", "..HVH..", "...V..."],
];
function watch(x, y, folded, expression = "alert", breath = 0, leaf = false) {
  return sprite({
    arms: "relaxed", gaze: [x < 14 ? -2 : 1, y < 8 ? -2 : 0],
    expression, leaf, breath,
    detail(draw) {
      if (x !== null) draw(x, y, wings[folded]);
    },
  });
}
export const login = [
  [460, watch(1, 11, 0)], [160, watch(1, 9, 1)], [210, watch(2, 7, 0)],
  [140, watch(3, 8, 1, "blink")], [200, watch(5, 6, 0, "curious")],
  [140, watch(6, 4, 1, "curious")], [180, watch(8, 2, 0, "curious")],
  [160, watch(10, 1, 1, "curious")], [210, watch(12, 0, 0, "curious")],
  [180, watch(15, 0, 1, "curious")], [220, watch(17, 0, 0, "blink", 1, true)],
  [440, watch(17, 0, 1, "smile", 1, true)], [550, watch(17, 0, 0, "smile", 1, true)],
  [260, watch(17, 0, 1, "curious", 1, true)], [140, watch(20, 0, 0, "curious")],
  [170, watch(23, 1, 1, "curious", 0, "up")], [180, watch(25, 3, 0)],
  [150, watch(27, 5, 1)], [170, watch(28, 7, 0)], [140, watch(29, 9, 1)],
  [450, watch(null, 9, 0, "content")], [120, watch(null, 9, 0, "blink")],
  [600, watch(null, 9, 0, "smile", -1)], [500, watch(null, 9, 0, "smile")],
  [150, watch(0, 12, 1, "blink")],
];

// Only the download page settles from the opening wave into this quiet loop.
const rest = (breath, expression, leaf, gaze) =>
  sprite({arms: "relaxed", breath, expression, leaf, gaze});
export const settle = [
  [130, sprite({wave: 1})], [170, sprite()], [240, rest(0, "smile")],
];
export const idle = [
  [480, rest(0, "content")], [420, rest(-1, "content", true)],
  [460, rest(-1, "content")], [130, rest(0, "blink")],
  [520, rest(0, "content", false, [-1, 0])],
  [450, rest(0, "content", "up", [-2, 0])],
  [440, rest(-1, "content", false, [-2, 0])],
  [330, rest(-1, "content", true, [-2, 0])],
  [130, rest(0, "blink", true)], [650, rest(0, "smile")],
  [540, rest(-1, "smile")], [410, rest(-1, "content")],
  [510, rest(0, "content", "up")], [140, rest(0, "blink")],
  [470, rest(0, "content", true)], [530, rest(-1, "content")],
];
