// Draw Piko's lakeside at native pixel resolution. Run with node scripts/render-landscape.mjs.
import sharp from "sharp";

const width = 240, height = 96;
// Zenith, horizon, clouds, distant peaks, foothills, forest, water, shore, grass, shade, flowers.
const scenes = {
  pagi:  "a5e7f1 fff1c9 fffff1 a1d7cc 64baae 338f88 7ed6ca 297c72 82c76f 1d615f ffe785",
  siang: "83d9fa d9f5ff fffefa 76c6d6 4da5b9 277e88 53c8d6 187979 83ca63 175763 fff198",
  sore:  "ffba92 ffe7af fff2ce eaa19b b57c91 725d81 ffa983 524572 d68569 35355e ffea86",
  malam: "142847 6a68a2 827cba 555897 38457d 203666 3b5790 142952 367986 101e40 ffe58d",
};

function draw(name, colors) {
  const rgb = hex => [...Buffer.from(hex, "hex")];
  const [sky, haze, cloud, peak, hills, woods, lake, bank, grass, shadow, light] =
    colors.split(" ").map(rgb);
  const night = name === "malam";
  const data = Buffer.alloc(width * height * 3);
  let seed = 91;
  const random = n => {
    seed = (seed * 16807) % 2147483647;
    return Math.floor(seed / 2147483647 * n);
  };
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  function bar(x, y, length, color) {
    if (y < 0 || y >= height) return;
    for (let u = Math.max(0, x); u < Math.min(width, x + length); u++)
      data.set(color, (u + y * width) * 3);
  }

  // Keep the left side of the sky clear for the date and greeting.
  for (let y = 0; y < 96; y++) {
    const skyColor = mix(sky, haze, Math.min(y / 72, 1));
    for (let x = 0; x < width; x++) {
      const amount = Math.max(0, 1 - x / 172) * (night ? 0.88 : 0.72);
      bar(x, y, 1, mix(skyColor, night ? sky : rgb("f0fcf6"), amount));
    }
  }
  if (night) {
    for (let i = 0; i < 60; i++)
      bar(135 + random(105), 2 + random(42), 1, mix(peak, cloud, random(10)/10));
    for (const [x,y] of [[119,8],[174,20],[194,6],[139,33],[227,32]]) {
      bar(x-1,y,3,light);
      bar(x,y-1,1,light);
      bar(x,y+1,1,light);
    }
  }
  for (const [x,y,w] of [[144,22,22],[149,39,43],[170,10,18],[210,35,46],[231,21,20],[87,55,37]]) {
    const base = mix(haze, cloud, 0.65);
    bar(x-6,y,4,base);
    for (let i = 0; i < w; i += 2) {
      const f = i / w;
      const h = Math.round(w * (0.14 + 0.075 * Math.sin(f*13)) * Math.sin(f*Math.PI));
      for (let j = 0; j < h; j++) bar(x+i,y-j,2,j < 2 ? base : cloud);
    }
    bar(x+3,y+2,Math.round(w*0.45),base);
  }

  function ridge(points, color, glint, trees = false) {
    let edge = 1;
    for (let x = 0; x < width; x++) {
      if (x > points[edge][0]) edge++;
      const [a,b] = points[edge-1], [c,d] = points[edge];
      const y = Math.floor(b + (d-b)*(x-a)/(c-a)) + random(2);
      const top = trees ? y - random(5) : y;
      for (let j = top; j < 77; j++)
        bar(x,j,1,!trees && d < b && j < y + random(6) + 1 ? glint : color);
    }
  }
  ridge([[0,62],[28,72],[85,67],[106,57],[116,60],[141,41],[151,50],[157,47],
    [172,60],[199,52],[219,43],[239,52]], peak, mix(peak,haze,0.38));
  ridge([[0,66],[42,72],[100,71],[123,61],[139,65],[160,55],[184,67],[230,49],[239,54]],
    hills, mix(peak,hills,0.45));
  ridge([[0,67],[40,76],[91,74],[129,69],[143,72],[164,66],[189,72],[239,58]],woods,woods,true);

  for (let y = 73; y < height; y++) {
    const water = mix(lake,bank,(y-73)/25);
    bar(0,y,width,water);
    for (let x = random(6); x < width; x += 6+random(16))
      bar(x,y,1+random(11),mix(water,haze,random(8)/16));
    bar(124+random(17),y,2+random(8),mix(water,cloud,0.65));
  }

  function pine(x, y, h, color) {
    for (let i = 0; i < h; i++) {
      const r = Math.floor((i+2)*0.19*(1+(i%6)*0.12));
      bar(x-r,y-h+i,1+2*r,color);
      if (r > 1) bar(x-r,y-h+i,random(3),mix(color,grass,0.24));
    }
  }
  for (const [x,y,h] of [[3,77,23],[12,79,15],[20,79,8],[149,82,16],
    [155,83,26],[164,84,11],[214,79,16],[225,80,29],[237,77,40]])
    pine(x,y,h,bank);

  // A grassy bank under the mascot, gently sloping away to reveal the lake.
  for (let x = 0; x < width; x++) {
    const level = x < 92 ? 75+x/4 : x < 168 ? 99-(x-92)*0.23 : 82-(x-168)*0.055;
    const top = Math.floor(level) + random(2);
    for (let y = top; y < height; y++) {
      bar(x,y,1,y < top+2 ? grass : y < top+6+random(4) ? bank : shadow);
      if (!random(11)) bar(x,y,random(4)+1,mix(grass,bank,0.48));
    }
    if (!random(6)) bar(x,top-1,1,grass);
  }
  for (const [x,y] of [[9,83],[22,86],[36,89],[146,92],[159,86],[211,86],[218,83],[231,87]]) {
    bar(x,y-1,1,grass);
    bar(x-1,y-2,3,light);
    bar(x,y-3,1,light);
  }
  return data;
}

for (const [name, colors] of Object.entries(scenes)) {
  await sharp(draw(name, colors), {raw:{width,height,channels:3}})
    .png({palette:true, colours:128, dither:0})
    .toFile(`public/telaga-${name}.png`);
}
