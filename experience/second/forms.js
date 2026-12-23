// 粒のゆくえ。 Where each grain belongs when it is a body, a word, or a room.
const {sin, cos, PI, abs, min, max, hypot, sqrt, floor} = Math;
let state = 20260926;
export const random = () => ((state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296);
const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
const mix = (a, b, t) => a + (b - a) * t;

export function seeds(n) {
  const out = new Float32Array(n * 4);
  for (let i = 0; i < out.length; i++) out[i] = random();
  return out;
}

/* A body, in metres, facing +z. No face, no clothes: only that someone is there.
   Each limb is [from, to, radius, radius, how softly it joins]. */
const both = list => list.flatMap(b => [b, [[-b[0][0], b[0][1], b[0][2]], [-b[1][0], b[1][1], b[1][2]], ...b.slice(2)]]);
const trunk = (y, lean = 0) => [
  [[0, y, 0], [0, y + .26, .005 + lean * .4], .135, .125, .1], [[0, y + .26, .005 + lean * .4], [0, y + .44, lean], .128, .115, .1],
  [[0, y + .52, lean], [0, y + .60, lean + .012], .052, .050, .05], [[0, y + .70, lean + .02], [0, y + .765, lean + .008], .083, .096, .05],
  ...both([[[.03, y + .47, lean], [.165, y + .44, lean - .005], .075, .068, .08]])
];
const poses = {
  sit: [...trunk(.20, .03), ...both([
    [[.085, .20, -.02], [.135, .135, .36], .105, .078, .08], [[.135, .115, .37], [.085, .065, -.10], .066, .055, .05],
    [[.185, .63, .02], [.235, .40, .04], .054, .044, .04], [[.235, .40, .04], [.085, .285, .24], .043, .034, .04], [[.085, .285, .24], [.02, .27, .285], .036, .026, .03]])],
  stand: [...trunk(.93), ...both([
    [[.085, .93, 0], [.095, .50, .012], .105, .066, .09], [[.095, .50, .012], [.10, .09, -.02], .062, .042, .05], [[.10, .045, -.02], [.115, .03, .13], .042, .032, .04],
    [[.185, 1.36, 0], [.235, 1.09, -.01], .054, .042, .04], [[.235, 1.09, -.01], [.245, .84, .05], .041, .031, .04], [[.245, .84, .05], [.24, .76, .07], .034, .024, .03]])],
  hold: [...trunk(.93, .06), ...both([
    [[.085, .93, 0], [.095, .50, .012], .105, .066, .09], [[.095, .50, .012], [.10, .09, -.02], .062, .042, .05], [[.10, .045, -.02], [.115, .03, .13], .042, .032, .04],
    [[.185, 1.36, .05], [.265, 1.20, .23], .056, .046, .05], [[.265, 1.20, .23], [.10, 1.17, .46], .044, .034, .04], [[.10, 1.17, .46], [.02, 1.15, .47], .036, .026, .03]])]
};
export function body(pose, n) {
  const bones = poses[pose], areas = [], place = new Float32Array(n * 4), normal = new Int8Array(n * 4);
  const skin = (x, y, z) => {
    let d = 9;
    for (const [a, b, p, q, k] of bones) {
      const u = b[0] - a[0], v = b[1] - a[1], w = b[2] - a[2], X = x - a[0], Y = y - a[1], Z = z - a[2];
      const t = clamp((X * u + Y * v + Z * w) / (u * u + v * v + w * w));
      const e = hypot(X - u * t, Y - v * t, Z - w * t) - mix(p, q, t), h = max(k - abs(d - e), 0) / k;
      d = min(d, e) - h * h * k * .25;
    }
    return d;
  };
  let sum = 0, k = 0;
  for (const [a, b, p, q] of bones) areas.push(sum += (hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) + p + q) * (p + q));
  const e = .003;
  for (let guard = 0; k < n && guard < n * 4; guard++) {
    const r = random() * sum, [a, b, p, q] = bones[areas.findIndex(v => v >= r)];
    const t = random(), g = random() * 2 - 1, f = random() * PI * 2, c = sqrt(1 - g * g), rad = mix(p, q, t) * 1.05;
    let x = mix(a[0], b[0], t) + c * cos(f) * rad, y = mix(a[1], b[1], t) + g * rad, z = mix(a[2], b[2], t) + c * sin(f) * rad, nx, ny, nz;
    for (let i = 0; i < 3; i++) {
      const d = skin(x, y, z);
      nx = skin(x + e, y, z) - d; ny = skin(x, y + e, z) - d; nz = skin(x, y, z + e) - d;
      const m = hypot(nx, ny, nz) || 1; nx /= m; ny /= m; nz /= m; x -= nx * d; y -= ny * d; z -= nz * d;
    }
    if (abs(skin(x, y, z)) > .006) continue;
    const open = clamp(skin(x + nx * .07, y + ny * .07, z + nz * .07) / .07);
    place.set([x, y, z, .35 + .65 * open], k * 4); normal.set([nx * 127, ny * 127, nz * 127, 0], k * 4); k++;
  }
  return {place, normal};
}

/* Pick n points from whatever is drawn, more of them where it is darker. */
function gather(g, w, h, n, put) {
  const a = g.getImageData(0, 0, w, h).data, cells = [], sums = [];
  let sum = 0;
  for (let i = 0; i < w * h; i++) if (a[i * 4 + 3] > 20) { cells.push(i); sums.push(sum += a[i * 4 + 3]); }
  if (!sum) return;
  for (let j = 0; j < n; j++) {
    const r = random() * sum;
    let lo = 0, hi = sums.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (sums[m] < r) lo = m + 1; else hi = m; }
    put(j, cells[lo] % w + random(), floor(cells[lo] / w) + random());
  }
}
const face = "'Experience Mincho','Hiragino Mincho ProN','Yu Mincho',serif";
function sheet(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', {willReadFrequently: true});
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000';
  return g;
}
/* 届いた言葉。 Four letters, each in its own cell: x, y, which letter. */
export function word(n) {
  const out = new Float32Array(n * 4), g = sheet(300, 300), each = floor(n / 4);
  [...'クンナー'].forEach((c, i) => {
    g.clearRect(0, 0, 300, 300); g.font = `270px ${face}`; g.fillText(c, 150, 156);
    gather(g, 300, 300, i < 3 ? each : n - each * 3, (j, x, y) => out.set([x / 150 - 1, 1 - y / 150, i, random()], (i * each + j) * 4));
  });
  return shuffled(out);
}
/* 言葉。 Words of two languages, hanging in the air. x, y, which, own. */
const words = ['世界', 'world', '言葉', 'word', 'わたし', 'I', 'あなた', 'you', '意味', 'meaning', '名前', 'name', '現実', 'reality', '理想', 'ideal',
  '時間', 'time', '正しさ', 'right', '自分', 'self', '愛', 'love', 'なぜ', 'why', '日本語', 'English'];
export const phrases = words.length;
export function language(n) {
  const out = new Float32Array(n * 4), g = sheet(420, 420);
  let k = 0;
  words.forEach((t, i) => {
    g.clearRect(0, 0, 420, 420);
    const latin = /[a-z]/i.test(t) && true;
    if (latin) { g.font = `${min(170, 760 / t.length)}px ${face}`; g.fillText(t, 210, 210); }
    else { const c = [...t], s = min(180, 390 / c.length); g.font = `${s}px ${face}`; c.forEach((q, j) => g.fillText(q, 210, 210 + (j - (c.length - 1) / 2) * s * 1.04)); }
    const m = i < words.length - 1 ? floor(n / words.length) : n - k;
    gather(g, 420, 420, m, (j, x, y) => out.set([x / 210 - 1, 1 - y / 210, i, random()], (k + j) * 4));
    k += m;
  });
  return shuffled(out);
}
// So that fewer grains still make the whole of it.
function shuffled(a) {
  for (let i = a.length / 4 - 1; i > 0; i--) {
    const j = floor(random() * (i + 1));
    for (let c = 0; c < 4; c++) { const t = a[i * 4 + c]; a[i * 4 + c] = a[j * 4 + c]; a[j * 4 + c] = t; }
  }
  return a;
}

/* The room, as light: x and y on the photograph, how near, how bright. */
export function room(n, photo, depth) {
  const W = 300, H = 400, g = sheet(W, H), look = img => { g.drawImage(img, 0, 0, W, H); return g.getImageData(0, 0, W, H).data; };
  const px = look(photo), dp = look(depth), lum = i => (px[i] * .3 + px[i + 1] * .59 + px[i + 2] * .11) / 255;
  const sums = new Float32Array(W * H), out = new Float32Array(n * 4);
  let total = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, r = x < W - 1 ? i + 4 : i, d = y < H - 1 ? i + W * 4 : i;
    sums[y * W + x] = total += .05 + min(1.5, 6 * (abs(lum(i) - lum(r)) + abs(lum(i) - lum(d)))) + min(1, abs(dp[i] - dp[r]) / 9 + abs(dp[i] - dp[d]) / 14);
  }
  for (let k = 0; k < n; k++) {
    const t = random() * total;
    let lo = 0, hi = sums.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (sums[m] < t) lo = m + 1; else hi = m; }
    out.set([(lo % W + random()) / W, (floor(lo / W) + random()) / H, dp[lo * 4] / 255, lum(lo * 4)], k * 4);
  }
  return out;
}
