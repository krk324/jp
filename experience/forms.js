// 粒のゆくえ。 The same grains are the room, the hand and the two people.
// Each function returns, for every grain, where it belongs in one of those forms.
const {sin, cos, PI, abs, min, max, hypot, sqrt, floor} = Math;
const tau = PI * 2;
let state = 20251128;
export const random = () => ((state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296);
const bell = () => (random() + random() + random() - 1.5) / 1.5;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
const mix = (a, b, t) => a + (b - a) * t;

export function seeds(n) {
  const out = new Float32Array(n * 4);
  for (let i = 0; i < out.length; i++) out[i] = random();
  return out;
}

/* The room. Every grain is a pixel of the photograph, set back into the
   depth it had: 1600 x 900, vanishing point 880, 440, back wall at depth 1. */
function inside(x, y, points) {
  let hit = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [a, b] = points[i], [c, d] = points[j];
    if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) hit = !hit;
  }
  return hit;
}
const sofa = [[0, 585], [30, 470], [190, 440], [385, 428], [418, 500], [560, 505], [575, 560], [570, 680], [350, 850], [20, 840], [0, 800]];
const bed = [[990, 640], [1030, 520], [1085, 465], [1282, 465], [1310, 516], [1390, 530], [1600, 640], [1600, 850], [1130, 870], [1070, 875]];
const table = [[657, 580], [680, 556], [705, 530], [750, 530], [836, 556], [834, 725], [660, 725]];
function depth(x, y) {
  if (inside(x, y, table)) return .72;
  if (inside(x, y, sofa)) return x < 360 && y > 590 ? .5 : mix(.55, .92, clamp((x - 60) / 480));
  if (inside(x, y, bed)) return y > 650 ? .52 : mix(.95, .54, clamp((y - 465) / 180));
  let d = 1;
  if (y > 440) d = min(d, 200 / (y - 440));
  if (y < 440) d = min(d, 375 / (440 - y));
  if (x < 880) d = min(d, 507 / (880 - x));
  else d = min(d, 475 / (x - 880));
  return d;
}
export function room(n, photo) {
  const W = 400, H = 225, sheet = document.createElement('canvas');
  sheet.width = W; sheet.height = H;
  const g = sheet.getContext('2d', {willReadFrequently: true});
  g.drawImage(photo, 0, 0, W, H);
  const px = g.getImageData(0, 0, W, H).data;
  const lum = i => (px[i] * .3 + px[i + 1] * .59 + px[i + 2] * .11) / 255;
  const sums = new Float32Array(W * H);
  let total = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    const right = x < W - 1 ? i + 4 : i, down = y < H - 1 ? i + W * 4 : i;
    // Outlines hold most of the grains, dark things some, bare wall a few.
    total += .16 + min(1.6, 7 * (abs(lum(i) - lum(right)) + abs(lum(i) - lum(down)))) + .55 * (1 - lum(i));
    sums[y * W + x] = total;
  }
  const place = new Float32Array(n * 4), hue = new Uint8Array(n * 4);
  for (let k = 0; k < n; k++) {
    const target = random() * total;
    let lo = 0, hi = sums.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (sums[mid] < target) lo = mid + 1; else hi = mid; }
    const x = (lo % W + random()) * 4, y = (floor(lo / W) + random()) * 4, i = lo * 4;
    place.set([x, y, depth(x, y), lum(i)], k * 4);
    hue.set([px[i], px[i + 1], px[i + 2], 255], k * 4);
  }
  return {place, hue};
}

/* 左手。 The back of a left hand as its owner sees it, +y toward the fingers. */
const fingers = [
  [[.300, .02, .02, .098], [.345, .33, .035, .088], [.352, .545, .02, .077], [.345, .715, -.012, .064]],
  [[.085, .055, .035, .100], [.098, .42, .055, .090], [.098, .675, .035, .079], [.090, .862, -.004, .066]],
  [[-.125, .025, .025, .095], [-.155, .365, .045, .085], [-.168, .600, .028, .075], [-.172, .778, -.006, .063]],
  [[-.310, -.055, 0, .083], [-.375, .205, .012, .073], [-.405, .372, 0, .064], [-.422, .510, -.025, .054]]
];
const thumb = [[.235, -.66, -.02, .135], [.455, -.40, -.02, .122], [.615, -.17, -.015, .098], [.700, .035, -.02, .076]];
const wrist = [[-.015, -.90, -.02, .185], [-.01, -2.35, -.05, .235]];
export const finger = {from: fingers[2][0], to: fingers[2][1], at: .47};
const bones = [];
for (const f of [...fingers, thumb]) for (let i = 1; i < f.length; i++) bones.push([f[i - 1], f[i], .04, i > 2]);
for (const f of fingers) bones.push([[f[0][0] * .55 - .01, -.80, -.02, .165], [f[0][0], f[0][1] - .02, f[0][2] - .02, .118], .1]);
bones.push([wrist[0], wrist[1], .12]);
const flat = 1.22;
function skin(x, y, z) {
  let d = 9;
  for (const [a, b, k] of bones) {
    const u = b[0] - a[0], v = b[1] - a[1], w = (b[2] - a[2]) * flat;
    const qx = x - a[0], qy = y - a[1], qz = (z - a[2]) * flat;
    const t = clamp((qx * u + qy * v + qz * w) / (u * u + v * v + w * w));
    const e = hypot(qx - u * t, qy - v * t, qz - w * t) - mix(a[3], b[3], t);
    const h = max(k - abs(d - e), 0) / k;
    d = min(d, e) - h * h * k * .25;
  }
  return d;
}
export function hand(n) {
  const unique = min(n, 40000), base = new Float32Array(unique * 4), out = new Float32Array(n * 4);
  const areas = [];
  let sum = 0;
  for (const [a, b, , end] of bones) areas.push(sum += (hypot(b[0] - a[0], b[1] - a[1]) + (end ? b[3] : 0)) * (a[3] + b[3]) * (a[1] < -.85 ? .75 : 1));
  const e = .004, L = [-.52, .50, .69];
  let k = 0;
  for (let guard = 0; k < unique && guard < unique * 5; guard++) {
    const r = random() * sum, bone = bones[areas.findIndex(v => v >= r)], [a, b, , end] = bone;
    const t = (end ? random() ** .72 : random()) * 1.24 - .12, rad = mix(a[3], b[3], clamp(t));
    // Only the side that can be seen, so none of the grains are wasted.
    const u = b[0] - a[0], v = b[1] - a[1], len = hypot(u, v), across = random() * 2.1 - 1.05;
    const tip = random() < .3 ? random() * 1.05 * rad : 0;
    let x = mix(a[0], b[0], t) - v / len * across * rad + u / len * tip, y = mix(a[1], b[1], t) + u / len * across * rad + v / len * tip;
    let z = mix(a[2], b[2], t) + rad * sqrt(max(0, 1 - min(1, across * across)));
    let nx, ny, nz;
    for (let step = 0; step < 4; step++) {
      const d = skin(x, y, z);
      nx = skin(x + e, y, z) - d; ny = skin(x, y + e, z) - d; nz = skin(x, y, z + e) - d;
      const m = hypot(nx, ny, nz) || 1; nx /= m; ny /= m; nz /= m;
      x -= nx * d; y -= ny * d; z -= nz * d;
    }
    if (nz < -.12 || abs(skin(x, y, z)) > .006) continue;
    const open = clamp(skin(x + nx * .07, y + ny * .07, z + nz * .07) / .07) * .6 + .4 * clamp(skin(x + nx * .2, y + ny * .2, z + nz * .2) / .2);
    let shade = clamp(.16 + .84 * max(0, nx * L[0] + ny * L[1] + nz * L[2])) * (.42 + .58 * open);
    shade += .12 * max(0, nx) ** 3;
    // Creases at the joints, tendons on the back, and nails.
    for (const f of [...fingers, thumb]) {
      for (const [j, wide] of [[1, .040], [2, .026]]) {
        const [p, q] = [f[j - 1], f[j]], l = hypot(q[0] - p[0], q[1] - p[1]);
        const along = ((x - q[0]) * (q[0] - p[0]) + (y - q[1]) * (q[1] - p[1])) / l;
        const off = abs((x - q[0]) * (q[1] - p[1]) - (y - q[1]) * (q[0] - p[0])) / l;
        if (abs(along) < wide && off < q[3] * .8) shade *= 1 - .24 * (1 - abs(along) / wide) * (.5 + .5 * cos(along * 330 + 5 * off));
      }
      const [p, q] = [f[2], f[3]], l = hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uy = (q[1] - p[1]) / l;
      const along = (x - q[0]) * ux + (y - q[1]) * uy, off = -(x - q[0]) * uy + (y - q[1]) * ux;
      const m = (abs((along + .22 * q[3]) / (q[3] * .74)) ** 3 + abs(off / (q[3] * .64)) ** 3);
      if (m < 1 && nz > .25) shade = clamp(shade * 1.04 + .14) + (m < .55 ? .06 : 0);
      else if (m < 1.42 && nz > .15) shade *= .74;
    }
    if (y < -.05 && y > -.75) for (const f of fingers) {
      const t2 = (y + .8) / (f[0][1] + .8), cx = mix(f[0][0] * .5, f[0][0], t2);
      shade += .045 * Math.exp(-(((x - cx) / .022) ** 2)) - .03 * Math.exp(-(((x - cx - .05) / .03) ** 2));
    }
    base.set([x, y, z, clamp(shade, .03, 1.25)], k++ * 4);
  }
  for (let i = 0; i < n; i++) {
    const j = (i % k) * 4, loose = i < k ? 0 : .006;
    out[i * 4] = base[j] + bell() * loose; out[i * 4 + 1] = base[j + 1] + bell() * loose;
    out[i * 4 + 2] = base[j + 2]; out[i * 4 + 3] = base[j + 3];
  }
  return out;
}

/* ふたり。 Two people, feet on y = 0, one unit tall, holding each other.
   w: 0 the traveller, 1 the other, 2 the ground, 3 the light between them. */
export function pair(n) {
  const S = 420, W = 640, H = 520, sheet = document.createElement('canvas');
  sheet.width = W; sheet.height = H;
  const g = sheet.getContext('2d', {willReadFrequently: true}), out = new Float32Array(n * 4);
  const fill = d => g.fill(new Path2D(d));
  const oval = (x, y, a, b, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, tau); g.fill(); };
  const line = (d, w) => { g.lineWidth = w; g.stroke(new Path2D(d)); };
  const cut = (d, w) => { g.globalCompositeOperation = 'destination-out'; line(d, w); g.globalCompositeOperation = 'source-over'; };
  let k = 0;
  function stamp(count, id, draw, z) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
    g.setTransform(S, 0, 0, S, W / 2, H - 40);
    g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round';
    draw();
    const a = g.getImageData(0, 0, W, H).data, cells = [], sums = [];
    let sum = 0;
    for (let y = 3; y < H - 3; y++) for (let x = 3; x < W - 3; x++) {
      const i = (y * W + x) * 4 + 3;
      if (a[i] < 8) continue;
      const rim = max(a[i] - a[i - 12], a[i] - a[i + 12], a[i] - a[i - W * 12], a[i] - a[i + W * 12], 0);
      cells.push(y * W + x); sums.push(sum += a[i] * .55 + rim * 1.5);
    }
    for (let j = 0; j < count && k < n; j++, k++) {
      const r = random() * sum;
      let lo = 0, hi = sums.length - 1;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (sums[mid] < r) lo = mid + 1; else hi = mid; }
      out.set([(cells[lo] % W + random() - W / 2) / S, (H - 40 - floor(cells[lo] / W) - random()) / S, z + .012 * bell(), id], k * 4);
    }
  }
  // The other, on the right, a little taller, facing left.
  const armB = 'M-.004 -.742Q-.05 -.715 -.085 -.685Q-.135 -.645 -.172 -.61';
  const armA = 'M-.085 -.745Q0 -.71 .075 -.625Q.115 -.59 .152 -.585';
  // Wet at the shoulders, nearly dry by the feet.
  const wash = (top, foot) => { const w = g.createLinearGradient(0, -1, 0, 0); w.addColorStop(.1, `rgba(255,255,255,${top})`); w.addColorStop(1, `rgba(255,255,255,${foot})`); g.fillStyle = w; };
  stamp(n * .27, 1, () => {
    wash(1, .38);
    oval(.030, -.958, .054, .068, .14);
    fill('M.02 -.90L.07 -.89Q.145 -.85 .158 -.72Q.165 -.60 .15 -.46L.16 -.40Q.155 -.2 .15 -.03L.155 0L.06 0L.075 -.03Q.075 -.22 .06 -.36Q.05 -.2 .045 -.03L.045 0L-.045 0L-.02 -.035Q-.01 -.25 -.012 -.45Q-.02 -.70 .0 -.80Z');
    cut('M.052 -.36Q.055 -.2 .052 0', .01);
    cut(armA, .062);
  }, -.03);
  // The traveller, hair tied back, facing right.
  stamp(n * .36, 0, () => {
    wash(1, .45);
    oval(-.052, -.905, .053, .066, -.16);
    oval(-.108, -.928, .027, .024, -.5);
    fill('M-.09 -.85L-.035 -.845Q-.005 -.76 -.008 -.62Q0 -.45 .012 -.27Q-.08 -.235 -.205 -.27Q-.165 -.48 -.168 -.64Q-.17 -.80 -.09 -.85Z');
    fill('M-.165 -.3L-.09 -.3L-.095 -.03L-.045 -.012L-.045 0L-.155 0Z');
    fill('M-.075 -.3L-.005 -.3L-.02 -.03L.03 -.012L.03 0L-.075 0Z');
    cut(armB, .060);
    line(armA, .050);
  }, .03);
  stamp(n * .06, 1, () => { line(armB, .048); }, .05);
  for (; k < n * .965; k++) {
    const x = bell() * 1.7, far = random() ** 2.4, fall = Math.exp(-x * x * .9);
    // Their shadow lies to the right, one shadow for the two of them.
    const cast = random() < .42;
    if (cast) { const t = random() ** .8; out.set([.02 + t * 1.05 + bell() * (.10 + .05 * t), -.012 - t * .12 + bell() * (.010 + .034 * t), 0, 2.6], k * 4); }
    else out.set([x, -.006 - far * .16 * fall + .004 * sin(x * 9), 0, 2], k * 4);
  }
  for (; k < n; k++) {
    const a = random() * tau, r = random() ** 1.7 * .062;
    out.set([-.006 + r * cos(a) * .8, .70 + r * sin(a), .09, 3], k * 4);
  }
  return out;
}

/* ありえた人生。 Sixteen views, drawn from the pages of the life story on the
   top page. The same view hangs in many places, never quite the same. */
export const views = ['chicago', 'stairs', 'coin', 'bridge', 'galaxy', 'silence', 'comedy', 'home',
  'circle', 'salon', 'forest', 'studio', 'book', 'people', 'voice', 'shadow'];
export const cell = {w: 384, h: 240, cols: 4};
export function drawView(g, i, points) {
  const {w, h, cols} = cell, x0 = i % cols * w, y0 = floor(i / cols) * h, k = h * .40;
  const warm = [7, 9, 6, 8].includes(i), hues = [[214, 30], [28, 34], [38, 40], [204, 34], [250, 30], [32, 18], [16, 38], [34, 52]];
  const [hue, sat] = warm ? [32, 50] : hues[i % 8];
  g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
  // A film still: light from one side, and most of it in the dark.
  const sky = g.createRadialGradient(x0 + w * (.25 + .5 * (i * .37 % 1)), y0 + h * .42, 4, x0 + w * .5, y0 + h * .5, w * .62);
  sky.addColorStop(0, `hsl(${hue} ${sat * .62}% ${warm ? 34 : 29}%)`); sky.addColorStop(.55, `hsl(${hue + 10} ${sat * .6}% 15%)`); sky.addColorStop(1, `hsl(${hue - 8} ${sat * .5}% 5%)`);
  g.fillStyle = sky; g.fillRect(x0, y0, w, h);
  const data = window.kuScenes?.build(views[i], points).data;
  if (data) for (let j = 0; j < data.length; j += 4) {
    const v = abs(data[j + 3]) % 4;
    if (v < .05) continue;
    g.globalAlpha = clamp(v * .8);
    g.fillStyle = data[j + 3] < 0 ? '#ffc766' : `hsl(${hue} 45% 90%)`;
    const size = data[j + 3] < 0 ? 1.7 : 1.15;
    g.fillRect(x0 + w / 2 + data[j] * k, y0 + h / 2 + data[j + 1] * k, size, size);
  }
  g.globalAlpha = 1; g.restore();
}
