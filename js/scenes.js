// 旅人と光。 One traveller, the one who stands before the ring in the prologue,
// walks through every page. The light he is after is far away in chapter one,
// inside him in chapter two, and in the window of his own house in chapter three.
//
// Each page is a cloud of points: x, y, z and a packed value. +y points down.
// |packed| = part * 4 + weight, and a negative value is a grain of the light.
// The parts are the ways ink can move. js/cosmos.js brings them to life.
window.kuScenes = (() => {
  'use strict';
  const {sin, cos, PI, sqrt, abs, min, max, floor, exp, hypot} = Math;
  const tau = PI * 2;
  const S = 210, W = Math.round(2.8 * S), H = Math.round(2.6 * S);
  const STILL = 0, BODY = 1, LEG = 2, LEG2 = 3, WATER = 4, SMOKE = 5, MIST = 6, SPIN = 7,
    PULSE = 8, STAIR = 10, CROWD = 11, GROW = 12, COIN = 13, SAND = 15, HANG = 16,
    ARRIVE = 17, RELEASE = 18, SHOT = 19, BREATH = 21, SHADOW = 22, VOICE = 23;

  let state = 1, g, out;
  const random = () => ((state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296);
  const bell = () => (random() + random() + random() - 1.5) / 1.5;
  const put = (x, y, z, part, weight = 1, light = false) => {
    const packed = part * 4 + max(.01, min(3.9, weight));
    out.push(x, y, z, light ? -packed : packed);
  };

  // Slow, blotted tone, like a wash drying on paper. About -1 to 1.
  const tone = (x, y) => (sin(x * 2.1 + 1.7 * sin(y * 1.3)) + sin(y * 2.9 - 1.2 * sin(x * 1.9 + 2)) + sin((x + y) * 4.7 + 3 * sin(x - y))) / 2.2;

  // Paint a silhouette, then let the grains settle where the brush was wettest.
  function stamp(n, part, draw, {z = 0, thick = .04, edge = .55, gain = 1, light = false} = {}) {
    if (!g) {
      const sheet = document.createElement('canvas');
      sheet.width = W; sheet.height = H;
      g = sheet.getContext('2d', {willReadFrequently: true});
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, H);
    g.setTransform(S, 0, 0, S, W / 2, H / 2);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.fillStyle = g.strokeStyle = '#fff';
    g.lineCap = g.lineJoin = 'round';
    draw(g);
    const data = g.getImageData(0, 0, W, H).data;
    const cells = [], sums = [];
    let sum = 0;
    for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
      const i = (y * W + x) * 4 + 3, a = data[i];
      if (a < 6) continue;
      const rim = max(a - data[i - 8], a - data[i + 8], a - data[i - 8 * W], a - data[i + 8 * W], 0);
      sum += a * (1 - edge) + rim * edge * 2.4;
      cells.push(y * W + x); sums.push(sum);
    }
    if (!sum) return;
    const z0 = typeof z === 'number' ? z : 0;
    for (let k = 0; k < n; k++) {
      const target = random() * sum;
      let lo = 0, hi = sums.length - 1;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (sums[mid] < target) lo = mid + 1; else hi = mid; }
      const c = cells[lo], x = ((c % W) + random() - W / 2) / S, y = (floor(c / W) + random() - H / 2) / S;
      // Where the brush was wet, where it ran dry, and a little dust off the edge.
      const small = gain > 1.8, wash = small || light ? 1 : .66 + .5 * tone(x * 2.3 + 7 * z0, y * 2.3 + n % 7);
      const stray = !small && random() < .045 ? .11 * random() : 0;
      put(x + stray * bell(), y + stray * bell(), (typeof z === 'function' ? z(x, y) : z) + bell() * thick, part,
        gain * wash * (stray ? .6 : 1) * (.62 + .55 * random()), light);
    }
  }
  const shape = (c, points, close = true) => {
    c.beginPath();
    points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    if (close) { c.closePath(); c.fill(); } else c.stroke();
  };
  const curve = (c, d) => c.fill(new Path2D(d));
  const oval = (c, x, y, rx, ry = rx, a = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, tau); c.fill(); };
  const at = (c, x, y, k, flip, draw) => {
    c.save(); c.translate(x, y); c.scale(flip ? -k : k, k); draw(c); c.restore();
  };

  /* The traveller. One unit tall, feet on the origin, hair tied back. */
  const side = c => {
    oval(c, .022, -.912, .055, .068);
    oval(c, -.052, -.962, .036, .032);
    curve(c, 'M-.02 -.86L.03 -.85Q.085 -.82 .088 -.7Q.09 -.52 .125 -.27Q.02 -.24 -.135 -.28Q-.085 -.5 -.09 -.7Q-.09 -.82 -.02 -.86Z');
  };
  const limb = c => curve(c, 'M-.045 -.33L.045 -.33L.03 -.03L.085 -.012L.085 0L-.03 0Z');
  const front = c => {
    oval(c, 0, -.91, .055, .068);
    oval(c, 0, -.988, .032, .027);
    curve(c, 'M-.03 -.85L.03 -.85Q.12 -.83 .13 -.72L.155 -.43L.105 -.42L.1 -.3L.075 0L.018 0L0 -.34L-.018 0L-.075 0L-.1 -.3L-.105 -.42L-.155 -.43L-.13 -.72Q-.12 -.83 -.03 -.85Z');
  };
  // Seated, legs folded. Also one unit tall.
  const seated = c => {
    oval(c, 0, -.85, .088, .108);
    oval(c, 0, -.972, .05, .042);
    curve(c, 'M-.04 -.76L.04 -.76Q.06 -.7 .19 -.665Q.255 -.62 .275 -.44L.335 -.21Q.47 -.16 .5 -.06Q.46 .02 .2 .01L-.2 .01Q-.46 .02 -.5 -.06Q-.47 -.16 -.335 -.21L-.275 -.44Q-.255 -.62 -.19 -.665Q-.06 -.7 -.04 -.76Z');
    c.globalCompositeOperation = 'destination-out';
    c.globalAlpha = .55; c.lineWidth = .014;
    c.stroke(new Path2D('M-.19 -.52Q-.21 -.3 -.05 -.19M.19 -.52Q.21 -.3 .05 -.19M-.36 -.1Q0 -.17 .36 -.05'));
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  };
  function walker(n, x, y, h, {flip = false, z = .16, still = false} = {}) {
    if (still) return stamp(n, BODY, c => at(c, x, y, h, flip, k => { side(k); limb(k); }), {z, gain: 1.9});
    stamp(n * .7, BODY, c => at(c, x, y, h, flip, side), {z, gain: 1.9});
    stamp(n * .15, LEG, c => at(c, x, y, h, flip, limb), {z, gain: 1.7});
    stamp(n * .15, LEG2, c => at(c, x, y, h, flip, limb), {z, gain: 1.4});
  }
  // A loose, dry line of ground. Weight gathers near `mid`.
  function ground(n, y, reach = 1.25, mid = 0, bump = .012) {
    for (let i = 0; i < n; i++) {
      const x = (random() * 2 - 1) * reach, fall = (1 - (x / reach) ** 2) ** 1.4;
      const depth = random() ** 3;
      put(x, y + bump * (sin(x * 5 + 1) + sin(x * 13)) + depth * .11 + .004 * bell(), .2 * bell(), STILL,
        fall * (1.1 - depth) * (.5 + .8 * exp(-3 * abs(x - mid))));
    }
  }
  function glow(n, x, y, r, z = 0, part = STILL, weight = 1.3) {
    for (let i = 0; i < n; i++) {
      const a = random() * tau, d = r * (random() < .72 ? sqrt(random()) * .62 : random() ** 1.4 * 1.6);
      put(x + d * cos(a), y + d * sin(a), z + bell() * r * .4, part, weight * (1.15 - .55 * d / r), true);
    }
  }

  // 一, 二, 三. The numerals of the chapters are one, two and three strokes.
  function numeral(n, strokes) {
    const total = strokes.reduce((s, k) => s + k[1], 0);
    const hash = k => { const v = sin(k * 91.7 + 3.1) * 4375.5; return v - floor(v); };
    const ramp = (lo, hi, v) => { const t = max(0, min(1, (v - lo) / (hi - lo))); return t * t * (3 - 2 * t); };
    strokes.forEach(([y, reach, body], stroke) => {
      const count = n * reach / total, hairs = 76;
      for (let i = 0; i < count; i++) {
        const k = floor(random() * hairs), h = (k + .5) / hairs - .5, own = hash(k + stroke * 100);
        const end = .86 + .15 * hash(k * 3.3 + stroke * 7) - .1 * h * h;
        const t = random() ** .92 * end;
        // Set down wet and slanted, pulled across, lifted while it still moves.
        const press = .8 + .17 * exp(-(((t - .05) / .09) ** 2)) - .1 * sin(PI * t) + .16 * ramp(.55, .9, t);
        const thirst = ramp(.05, .95, t) * 1.02 + abs(h) * .22;
        const grip = .5 + .5 * sin(t * (9 + own * 16) + own * 40);
        const bare = grip * .62 + own * .5 < thirst - .32;
        if (bare && random() < .9) { i -= .45; continue; }
        const x = (t * 2 - 1) * reach + h * .07 * (1 - ramp(0, .2, t)) - .03 * hash(k * 1.7) * (1 - ramp(0, .2, t)) + .006 * bell();
        const lift = -.09 * (t - .5) + .035 * (2 * t - 1) ** 2 - .02 * sin(t * 7);
        put(x, y + lift + h * body * press * 1.25 + .0045 * bell(), h * .2, STILL, (1.15 - .5 * t) * (.5 + .7 * random()) * (.7 + .5 * own));
      }
      for (let i = 0; i < n * .012; i++) {
        const near = random() ** 2;
        put((random() * 2 - .7) * reach, y + (random() - .5) * (.3 + body * 2.2) * near, .3 * bell(), STILL, 1.1 * random());
      }
    });
  }

  const pages = {
    one: n => numeral(n, [[0, 1.08, .27]]),
    two: n => numeral(n, [[-.34, .7, .2], [.34, 1.08, .24]]),
    three: n => numeral(n, [[-.52, .78, .17], [0, .62, .16], [.52, 1.1, .22]]),

    /* 一 — the light is out there. */
    // Chicago from the lake. A boy on the shore, a crack in the night.
    chicago(n) {
      const line = .2;
      const city = c => {
        const blocks = [[-1.12,.13,.2],[-1,.12,.34],[-.9,.09,.27],[-.79,.12,.46],[-.68,.08,.38],[-.6,.1,.56],[-.51,.06,.44],
          [-.18,.1,.52],[-.08,.09,.7],[.02,.08,.46],[.11,.1,.6],[.21,.08,.8],[.29,.08,.5],[.66,.1,.58],[.76,.09,.42],[.86,.11,.5],[.98,.1,.3],[1.09,.12,.2]];
        for (const [x, w, h] of blocks) c.fillRect(x - w / 2, line - h, w * .93, h);
        // Two towers everyone in the city can find.
        c.fillRect(-.45, line - .62, .22, .62); c.fillRect(-.43, line - .92, .18, .4); c.fillRect(-.4, line - 1.1, .12, .3);
        c.fillRect(-.378, line - 1.32, .012, .24); c.fillRect(-.318, line - 1.29, .012, .22);
        shape(c, [[.37, line], [.425, line - .98], [.545, line - .98], [.6, line]]);
        c.fillRect(.445, line - 1.2, .011, .24); c.fillRect(.512, line - 1.2, .011, .24);
        c.globalCompositeOperation = 'destination-out'; c.globalAlpha = .8;
        for (let y = line - 1; y < line - .03; y += .042) for (let x = -1.15; x < 1.15; x += .031) {
          if (random() < .43) c.fillRect(x, y, .014, .022);
        }
        c.globalAlpha = .5; c.lineWidth = .009;
        for (let i = 0; i < 4; i++) {
          const a = line - .02 - i * .245, b = a - .24, l = k => .37 + .055 * (line - k) / .98, r = k => .6 - .055 * (line - k) / .98;
          c.stroke(new Path2D(`M${l(a)} ${a}L${r(b)} ${b}M${r(a)} ${a}L${l(b)} ${b}`));
        }
        c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
      };
      stamp(n * .55, STILL, city, {z: (x, y) => -.12 + .1 * sin(floor(x * 9) * 4), edge: .42});
      stamp(n * .15, WATER, c => {
        c.save(); c.translate(0, line * 2 + .02); c.scale(1, -.52); c.translate(0, line * .92); c.translate(0, -line); city(c); c.restore();
        c.globalCompositeOperation = 'destination-in';
        const fade = c.createLinearGradient(0, line, 0, line + .5);
        fade.addColorStop(0, '#ffff'); fade.addColorStop(1, '#fff0');
        c.fillStyle = fade; c.fillRect(-1.4, line, 2.8, .6);
      }, {edge: .2, gain: .62});
      for (let i = 0; i < n * .07; i++) {
        const y = random() ** 1.5;
        put((random() * 2 - 1) * 1.25, line + .02 + y * .55, .3 * y, WATER, .75 * (1 - y * .6) * random());
      }
      glow(n * .05, .84, -.72, .12, -.35);
      ground(n * .06, .82, 1.15, -.5);
      walker(n * .05, -.52, .84, .3, {still: true, z: .35});
      for (let i = 0; i < n * .02; i++) put(random() * tau, .9, .5, SHOT, 1.2);
    },
    // The stairs keep sliding away under him. The sun stays where it is.
    stairs(n) {
      stamp(n * .72, STAIR, c => {
        for (let i = -9; i < 9; i++) {
          const x = i * .2, y = .3 - i * .13;
          const fade = c.createLinearGradient(0, y, 0, y + .62);
          fade.addColorStop(0, '#ffffffd0'); fade.addColorStop(.09, '#ffffff66'); fade.addColorStop(1, '#fff0');
          c.fillStyle = fade; c.fillRect(x, y, .2, .62);
          c.fillStyle = '#fff'; c.fillRect(x - .02, y - .006, .222, .017); c.fillRect(x - .004, y, .012, .13);
        }
      }, {z: (x, y) => (y - .3 + x * .65) * .3, edge: .25, gain: .95});
      walker(n * .13, .02, .325, .52);
      glow(n * .09, .83, -.86, .17, -.4);
      for (let i = 0; i < n * .06; i++) {
        const a = random() * tau, r = .3 + .07 * floor(random() * 4);
        put(.83 + r * cos(a), -.86 + r * sin(a), -.4, STILL, .34);
      }
    },
    // A coin the size of the sky. Scroll to the morning of the hack and it is sand.
    coin(n) {
      const R = .7, m = floor(n * .82);
      const yen = [[-.3,-.42,0,-.04], [.3,-.42,0,-.04], [0,-.04,0,.44], [-.25,.04,.25,.04], [-.25,.2,.25,.2]];
      for (let i = 0; i < m; i++) {
        const k = random();
        const face = random() < .5 ? 1 : -1;
        let x, y, z = face * .055, w = 1, light = false;
        if (k < .36) {
          const [a, b, c, d] = yen[floor(random() * 5)], t = random();
          x = (a + (c - a) * t + .042 * bell()) * .98; y = b + (d - b) * t + .042 * bell(); w = 1.55; light = true;
          x *= face;
        } else if (k < .56) {
          const a = random() * tau; x = R * cos(a); y = R * sin(a); z = (random() - .5) * .12;
          w = .6 + .7 * (floor(a * 40) % 2);
        } else if (k < .76) {
          const a = random() * tau, r = R * (random() < .5 ? .97 : .86) + .012 * bell(); x = r * cos(a); y = r * sin(a); w = 1.2; light = random() < .5;
        } else {
          const a = random() * tau, r = R * .84 * sqrt(random()); x = r * cos(a); y = r * sin(a); w = .42;
        }
        put(x, y - .2, z, COIN, w, light);
      }
      ground(n * .1, .9, 1.2, -.3);
      walker(n * .07, -.86, .92, .38, {still: true, z: .3});
    },
    // The bridge into the fog. The money is on the other side.
    bridge(n) {
      const P = (u, v) => { const k = 1 / (1 + u * 1.55); return [-.98 + 1.92 * u * 1.9 * k * .85, .2 + (v - .2) * k * 1.02]; };
      const span = (c, u0, u1, f, w) => {
        for (let i = 0; i < 40; i++) {
          const a = u0 + (u1 - u0) * i / 40, b = u0 + (u1 - u0) * (i + 1) / 40;
          c.lineWidth = w / (1 + a * 1.55);
          shape(c, [P(a, f(a)), P(b, f(b))], false);
        }
      };
      const near = .24, far = 1.5, deck = .5;
      const sag = u => u < near ? -.98 + (near - u) * 4.4 : u < far ? .3 - 1.28 * (((u - (near + far) / 2) / ((far - near) / 2)) ** 2) : -.98 + (u - far) * 3.2;
      stamp(n * .7, STILL, c => {
        span(c, -.12, 3, () => deck, .075);
        span(c, -.12, 3, () => deck + .1, .022);
        span(c, -.1, 2, u => min(sag(u), deck), .034);
        c.globalAlpha = .55;
        for (let u = -.1; u < 1.95; u += .045) {
          const top = min(sag(u), deck);
          c.lineWidth = .011 / (1 + u * 1.55); shape(c, [P(u, top), P(u, deck)], false);
        }
        c.globalAlpha = 1;
        for (const u of [near, far]) {
          const k = 1 / (1 + u * 1.55), [x, top] = P(u, -1.08), [, foot] = P(u, 1.02);
          for (const s of [-1, 1]) shape(c, [[x + s * .085 * k - .032 * k, top], [x + s * .085 * k + .032 * k, top], [x + s * .1 * k + .046 * k, foot], [x + s * .1 * k - .046 * k, foot]]);
          for (const v of [-1.02, -.66, -.28, .1, .78]) { const y = P(u, v)[1]; c.fillRect(x - .1 * k, y, .2 * k, .062 * k); }
        }
        c.globalAlpha = .22; const mist = c.createLinearGradient(.45, 0, 1.3, 0);
        mist.addColorStop(0, '#fff'); mist.addColorStop(.5, '#fff'); mist.addColorStop(1, '#fff0');
        c.fillStyle = mist; curve(c, 'M.45 .42Q.7 .26 .86 .3T1.2 .18L1.36 .2V.42Q.9 .5 .45 .42Z');
      }, {z: x => .25 - (x + 1) * .3, edge: .4});
      walker(n * .07, ...P(.085, .455), .32);
      glow(n * .06, .86, .02, .12, -.4);
      for (let i = 0; i < n * .17; i++) {
        const layer = floor(random() * 3);
        put((random() * 2 - 1) * 1.3, .62 + layer * .1 + .07 * bell(), .2 - layer * .1, MIST, .55 + .4 * random());
      }
    },

    /* 二 — the light turns inward. */
    galaxy(n) {
      for (let i = 0; i < n * .84; i++) {
        const r = random() ** .62, arm = floor(random() * 3), loose = random() < .16 ? 3 : .3 + .75 * random() ** 2;
        const a = arm * tau / 3 + r * 4.6 + loose * bell();
        const x = r * 1.12 * cos(a), y = r * 1.12 * sin(a);
        const core = r < .2;
        put(x + .02 * bell(), y - .24, .1 * bell() * exp(-4 * r) + .02 * bell(), SPIN, (1.2 - .8 * r) * (loose > 2 ? .5 : 1) * (.4 + random()), core || random() < .025);
      }
      ground(n * .09, .92, 1.1, 0);
      stamp(n * .07, BODY, c => at(c, 0, .94, .34, false, front), {z: .25, gain: 1.9});
    },
    // Twelve rings for twelve days.
    silence(n) {
      stamp(n * .42, BREATH, c => at(c, 0, .6, 1.02, false, seated), {z: .1, gain: 1.35, edge: .42});
      for (let i = 0; i < n * .52; i++) {
        const k = floor(random() * 12), a = random() * tau, r = .42 + k * .066;
        const under = sin(a) > .62 ? .25 : 1;
        put(r * cos(a) + .005 * bell(), .12 + r * sin(a) + .005 * bell(), -.12, PULSE, (.95 - k * .05) * under * (.4 + random()));
      }
      glow(n * .06, 0, .13, .05, .2, BREATH);
    },
    // A small man, and the size of the shadow he would like to cast.
    shadow(n) {
      stamp(n * .55, SHADOW, c => {
        at(c, .06, .98, 2.02, false, front);
        c.globalCompositeOperation = 'destination-in';
        const fade = c.createLinearGradient(0, -1.05, 0, .98);
        fade.addColorStop(0, '#fff'); fade.addColorStop(.6, '#fffc'); fade.addColorStop(1, '#fff5');
        c.fillStyle = fade; c.fillRect(-1.4, -1.3, 2.8, 2.6);
      }, {z: -.42, thick: .1, edge: .2, gain: .74});
      for (let i = 0; i < n * .13; i++) {
        const a = random() * tau, ray = random() < .45, r = ray ? .33 + .2 * random() : .3 + .008 * bell();
        const b = ray ? floor(a * 28 / tau) * tau / 28 + .008 * bell() : a;
        put(.06 + r * cos(b), -.86 + r * sin(b), -.46, SHADOW, ray ? .6 : 1.5, true);
      }
      ground(n * .12, .97, 1.2, 0);
      stamp(n * .14, BODY, c => at(c, .05, 1, .44, false, front), {z: .36, gain: 2});
    },
    // One light, one microphone, a room about to laugh.
    comedy(n) {
      stamp(n * .3, STILL, c => {
        const fade = c.createLinearGradient(0, -1.2, 0, .55);
        fade.addColorStop(0, '#fffc'); fade.addColorStop(1, '#fff3'); c.fillStyle = fade;
        shape(c, [[-.05, -1.22], [.05, -1.22], [.66, .55], [-.66, .55]]);
      }, {z: -.1, thick: .3, edge: .28, gain: .42});
      for (let i = 0; i < n * .13; i++) {
        const a = random() * tau, r = sqrt(random());
        put(.68 * r * cos(a), .55 + .13 * r * sin(a), .3 * r * sin(a), STILL, .8, random() < .75);
      }
      stamp(n * .23, BODY, c => at(c, -.02, .56, .86, false, k => {
        oval(k, 0, -.91, .055, .068); oval(k, 0, -.988, .032, .027);
        curve(k, 'M-.03 -.85L.03 -.85Q.12 -.83 .13 -.72L.115 -.34L.09 0L.024 0L0 -.34L-.024 0L-.09 0L-.115 -.34L-.13 -.72Q-.12 -.83 -.03 -.85Z');
        // One hand on the stand, the other mid-sentence.
        k.lineWidth = .046; k.stroke(new Path2D('M-.105 -.78L-.23 -.61L-.37 -.7M.105 -.78L.2 -.62L.155 -.7'));
      }), {z: .1, gain: 1.9});
      stamp(n * .05, STILL, c => {
        c.lineWidth = .014; c.stroke(new Path2D('M.12 .55V-.12L.045 -.2')); oval(c, .034, -.212, .034, .025, .8); oval(c, .12, .555, .1, .018);
      }, {z: .16, gain: 2});
      for (let row = 0; row < 2; row++) {
        stamp(n * .14, CROWD, c => {
          for (let i = -6; i <= 6; i++) {
            const x = (i + row * .5) * .205 + .03 * sin(i * 7), y = .86 + row * .17 + .02 * cos(i * 5), k = .078 + row * .012;
            oval(c, x, y, k * .72, k); oval(c, x, y + k * 2.1, k * 1.45, k * 1.2);
          }
          c.globalCompositeOperation = 'destination-in';
          const fade = c.createRadialGradient(0, .82, .2, 0, .82, 1.25);
          fade.addColorStop(0, '#fff'); fade.addColorStop(.6, '#fffc'); fade.addColorStop(1, '#fff0');
          c.fillStyle = fade; c.fillRect(-1.4, .5, 2.8, .8);
        }, {z: .3 + row * .16, gain: 1.15, edge: .5});
      }
    },
    // The same seat, until even the breath is let go. What stays is a circle.
    release(n) {
      stamp(n * .56, RELEASE, c => at(c, 0, .6, 1.02, false, seated), {z: .1, gain: 1.3, edge: .42});
      for (let i = 0; i < n * .4; i++) {
        const t = random(), a = -.6 + 5.9 * t, hair = bell();
        const press = .035 + .1 * (.5 - .5 * cos(a + .5));
        put((.84 + press * hair) * cos(a), .06 + (.84 + press * hair) * sin(a), .04 * bell(), ARRIVE, (1.25 - .9 * t ** 3) * (.4 + .8 * random()));
      }
      glow(n * .04, 0, .13, .045, .2);
    },

    /* 三 — the light was at home. */
    home(n) {
      stamp(n * .08, STILL, c => {
        const fade = c.createLinearGradient(0, -.6, 0, .4);
        fade.addColorStop(0, '#fff'); fade.addColorStop(1, '#fff0'); c.fillStyle = fade;
        curve(c, 'M-1.35 .4L-1 -.02L-.82 -.12L-.55 -.44L-.42 -.36L-.18 -.12L.1 -.3L.42 -.02L.8 -.2L1.35 .4Z');
      }, {z: -.5, gain: .5, edge: .5});
      const house = c => {
        c.translate(.54, .575); c.scale(1.1, .84); c.translate(-.54, -.575);
        // A deep tiled roof over a low, wide room.
        curve(c, 'M-.08 .02Q.13 -.08 .22 -.36L.86 -.36Q.95 -.08 1.18 .02L1.16 .06Q.55 .02 -.06 .06Z');
        c.fillRect(.18, -.42, .72, .07);
        c.fillRect(.06, .05, .045, .5); c.fillRect(1.0, .05, .045, .5); c.fillRect(.42, .05, .03, .5); c.fillRect(.8, .05, .03, .5);
        c.fillRect(-.02, .53, 1.14, .045); c.fillRect(.06, .08, .98, .028);
        c.globalAlpha = .55; c.fillRect(.83, .1, .17, .44);
        c.globalAlpha = 1; c.globalCompositeOperation = 'destination-out'; c.lineWidth = .009; c.globalAlpha = .75;
        for (let i = -8; i <= 8; i++) c.stroke(new Path2D(`M${.54 + i * .04} -.34Q${.54 + i * .055} -.1 ${.54 + i * .072} .05`));
      };
      stamp(n * .42, STILL, house, {z: -.05, edge: .4, gain: 1.15});
      // Paper screens, lit from inside.
      stamp(n * .17, STILL, c => {
        c.translate(.54, .575); c.scale(1.1, .84); c.translate(-.54, -.575);
        c.fillRect(.115, .12, .295, .4); c.fillRect(.465, .12, .32, .4);
        c.globalCompositeOperation = 'destination-out'; c.lineWidth = .013;
        for (const x of [.21, .31, .57, .68]) c.stroke(new Path2D(`M${x} .1V.54`));
        for (const y of [.25, .38]) c.stroke(new Path2D(`M.1 ${y}H.8`));
      }, {z: -.02, edge: .12, gain: .9, light: true});
      for (let i = 0; i < n * .035; i++) put(.8 + .02 * bell(), -.26, .8, SMOKE, .75);
      ground(n * .12, .6, 1.3, .2);
      for (let i = 0; i < n * .03; i++) put(.05 + .8 * random() - .25 * random(), .62 + .16 * random(), .2, STILL, .6 * random(), true);
      walker(n * .1, -.8, .66, .5, {z: .22});
      stamp(n * .045, BODY, c => at(c, -.24, .655, .27, true, k => {
        oval(k, 0, -.86, .088, .1);
        curve(k, 'M-.05 -.77H.05Q.12 -.72 .13 -.5L.17 -.27H.07L.06 0H.01L0 -.24L-.05 0H-.1L-.06 -.27H-.17L-.12 -.5Q-.12 -.72 -.05 -.77Z');
        k.lineWidth = .05; k.stroke(new Path2D('M.08 -.68L.26 -.86M-.08 -.68L-.22 -.52'));
      }), {z: .2, gain: 1.9});
    },
    // A place kept open in the middle.
    circle(n) {
      const seats = 9;
      for (let i = 0; i < seats; i++) {
        const a = tau * (i + .5) / seats - PI / 2, depth = sin(a), k = .39 * (1 + .24 * depth);
        stamp(n * .072 * (1 + .3 * depth), BODY, c => at(c, .88 * cos(a), .3 + .37 * depth, k, false, seated),
          {z: .55 * depth, gain: 1.15 + .3 * depth, edge: .4});
      }
      for (let i = 0; i < n * .17; i++) {
        const a = random() * tau, k = floor(random() * 5), r = .3 + k * .145;
        put(r * cos(a) + .004 * bell(), .28 + r * .42 * sin(a) + .003 * bell(), .6 * r * sin(a), PULSE, .62 * (.4 + random()), k < 1);
      }
      glow(n * .1, 0, .2, .085, .02);
      for (let i = 0; i < n * .06; i++) put(.05 * bell(), .16, .85, SMOKE, 1.2, true);
    },

    /* 営 — lights he now tends. */
    // Nine lamps for nine salons. Hands, and someone's hair.
    salon(n) {
      for (let i = 0; i < 9; i++) {
        const x = -1.04 + i * .26, y = -.62 + .17 * sin(i * 2.1 + .4);
        for (let k = 0; k < n * .006; k++) put(x, -1.2 + (y + 1.2) * random(), -.1, HANG, .55);
        for (let k = 0; k < n * .02; k++) {
          const a = random() * tau, r = .05 * sqrt(random());
          put(x + r * cos(a), y + .03 + r * 1.1 * sin(a), -.1 + .05 * bell(), HANG, 1.3, true);
        }
      }
      ground(n * .1, .93, 1.15, 0);
      stamp(n * .32, BODY, c => at(c, -.33, .95, 1.12, false, k => {
        oval(k, .03, -.912, .052, .066);
        curve(k, 'M-.05 -.93Q-.05 -1.0 .03 -.985Q.085 -.975 .08 -.94Q.02 -.95 .005 -.86Q.0 -.78 -.035 -.72Q-.085 -.8 -.05 -.93Z');
        curve(k, 'M-.02 -.86L.03 -.85Q.08 -.82 .085 -.7Q.08 -.55 .11 -.27L.07 -.26L.06 0H-.0L-.01 -.25L-.03 0H-.09L-.08 -.27L-.12 -.28Q-.075 -.5 -.085 -.7Q-.085 -.82 -.02 -.86Z');
        k.lineWidth = .042; k.stroke(new Path2D('M.03 -.79L.17 -.68L.31 -.755M.0 -.77L.13 -.63L.3 -.69'));
      }), {z: .05, gain: 1.35, edge: .5});
      stamp(n * .3, BODY, c => {
        c.save(); c.translate(.12, .95);
        oval(c, .03, -.86, .07, .088, .1);
        curve(c, 'M-.06 -.89Q-.04 -.98 .05 -.965Q.105 -.95 .1 -.905Q.03 -.93 .01 -.86Q.0 -.74 -.03 -.62Q-.11 -.6 -.1 -.72Q-.09 -.82 -.06 -.89Z');
        curve(c, 'M-.02 -.77H.05Q.11 -.74 .12 -.62L.13 -.44L.42 -.42Q.47 -.4 .46 -.34L.45 0H.38L.37 -.3L.02 -.29Q-.08 -.3 -.07 -.45Q-.09 -.7 -.02 -.77Z');
        c.fillRect(-.13, -.5, .035, .25); c.fillRect(-.13, -.27, .42, .04); c.fillRect(.09, -.24, .03, .22); c.fillRect(-.06, -.03, .32, .025);
        c.restore();
      }, {z: .08, gain: 1.35, edge: .5});
    },
    // The tree grows as you read. He will not be here to see it finished.
    forest(n) {
      const limbs = [];
      (function branch(x, y, a, len, w, depth) {
        const b = a + .16 * bell(), x2 = x + len * cos(b), y2 = y + len * sin(b);
        limbs.push([x, y, x2, y2, w, depth]);
        if (depth > 7) return;
        const forks = depth < 1 ? 3 : random() < .35 ? 3 : 2;
        for (let i = 0; i < forks; i++) branch(x2, y2, b + (i - (forks - 1) / 2) * (.62 + .22 * random()) + .1 * bell(), len * (.73 + .12 * random()), w * .66, depth + 1);
      })(0, .84, -PI / 2, .42, .15, 0);
      stamp(n * .52, GROW, c => {
        for (const [x, y, x2, y2, w] of limbs) { c.lineWidth = max(.005, w); shape(c, [[x, y], [x2, y2]], false); }
        c.lineWidth = .03;
        c.stroke(new Path2D('M-.04 .8Q-.14 .92 -.5 .94M.04 .8Q.16 .94 .46 .95M0 .82Q-.04 .96 -.16 1.02M.02 .82Q.08 .98 .22 1.04'));
      }, {z: (x, y) => .22 * sin(x * 6 + y * 3), edge: .3, gain: 1.05});
      const tips = limbs.filter(l => l[5] > 5);
      for (let i = 0; i < n * .33; i++) {
        const l = tips[floor(random() * tips.length)];
        put(l[2] + .07 * bell(), l[3] + .06 * bell(), .22 * sin(l[2] * 6 + l[3] * 3) + .12 * bell(), GROW, .28 + .7 * random() ** 2);
      }
      ground(n * .08, .86, 1.15, 0);
      walker(n * .045, -.62, .9, .24, {still: true, z: .3});
      glow(n * .025, -.44, .86, .035, .3);
    },
    // Three voices leave one microphone.
    voice(n) {
      stamp(n * .4, STILL, c => {
        c.save(); c.translate(0, -.12); c.rotate(.16);
        c.beginPath(); c.roundRect(-.2, -.62, .4, .78, .2); c.fill();
        c.globalCompositeOperation = 'destination-out'; c.lineWidth = .011; c.globalAlpha = .7;
        for (let y = -.55; y < -.02; y += .052) c.stroke(new Path2D(`M-.2 ${y}Q0 ${y + .035} .2 ${y}`));
        for (let x = -.14; x < .16; x += .056) c.stroke(new Path2D(`M${x} -.62V0`));
        c.globalAlpha = 1; c.lineWidth = .026; c.stroke(new Path2D('M-.22 .01H.22'));
        c.globalCompositeOperation = 'source-over'; c.lineWidth = .034;
        c.stroke(new Path2D('M-.29 -.16V-.02Q-.27 .29 0 .29Q.27 .29 .29 -.02V-.16M0 .3V.42'));
        c.restore();
        c.lineWidth = .036; c.stroke(new Path2D('M-.06 .3L-.07 .92')); curve(c, 'M-.38 .98Q-.36 .9 -.07 .89Q.22 .9 .24 .98Z');
      }, {z: (x, y) => abs(x) < .2 && y < .1 ? .3 * sqrt(max(0, .04 - x * x)) * 4 : .05, edge: .35, gain: 1.05});
      for (let i = 0; i < n * .55; i++) {
        const v = floor(random() * 3), t = random(), s = random() < .5 ? -1 : 1;
        put(s * (.34 + .98 * t), -.42 + v * .3 + .004 * bell() + (floor(random() * 5) - 2) * .012, (v - 1) * .16, VOICE, (1.25 - t) * (.5 + .7 * random()), v === 1 && random() < .5);
      }
      glow(n * .012, .02, .06, .018, .24);
    },
    // Two people, two microphones, one table.
    studio(n) {
      const person = k => {
        oval(k, .05, -.87, .09, .112, .05);
        curve(k, 'M-.05 -.77L.06 -.75Q.14 -.7 .16 -.55L.36 -.5L.35 -.43L.12 -.44Q.12 -.3 .14 -.2L.42 -.19Q.48 -.17 .47 -.1L.46 .22H.38L.37 -.06L.0 -.05Q-.11 -.08 -.11 -.25Q-.14 -.6 -.05 -.77Z');
      };
      stamp(n * .3, BODY, c => { at(c, -.78, .6, .95, false, k => { person(k); oval(k, -.045, -.98, .05, .044); }); }, {z: .1, gain: 1.35, edge: .5});
      stamp(n * .3, BODY, c => { at(c, .78, .6, .95, true, k => { person(k); curve(k, 'M.1 -.98Q-.06 -1.02 -.06 -.86Q-.06 -.74 -.1 -.66L-.02 -.68Q.02 -.8 .1 -.98Z'); }); }, {z: .1, gain: 1.35, edge: .5});
      stamp(n * .13, STILL, c => {
        c.fillRect(-.42, .3, .84, .03); c.fillRect(-.02, .32, .04, .5); oval(c, 0, .82, .2, .018);
        c.lineWidth = .013; c.stroke(new Path2D('M-.24 .3L-.3 .0L-.43 -.1M.24 .3L.3 .0L.43 -.1'));
        oval(c, -.47, -.135, .055, .032, .66); oval(c, .47, -.135, .055, .032, -.66);
      }, {z: .15, gain: 1.6, edge: .3});
      for (let i = 0; i < n * .2; i++) {
        const x = (random() * 2 - 1) * .4;
        put(x, -.17 + .003 * bell() + (floor(random() * 4) - 1.5) * .014, .12, VOICE, 1.2 * (.4 + random()), true);
      }
      ground(n * .06, .84, 1.15);
    },
    // Open the book and a town stands up.
    book(n) {
      const fold = x => -.1 * sin(min(1, abs(x) / 1.05) * PI) - .05;
      for (let i = 0; i < n * .5; i++) {
        const u = (random() * 2 - 1), v = random(), rim = random();
        let x = u * 1.08, d = v;
        if (rim < .16) d = random() < .5 ? 0 : 1; else if (rim < .24) x = (random() < .5 ? -1 : 1) * 1.08; else if (rim < .28) x = 0;
        const line = rim > .28 && abs(sin(v * 34)) > .8 && abs(u) > .12 && abs(u) < .88;
        const pages = rim < .16 ? floor(random() * 5) * .012 : 0;
        put(x * (.82 + .2 * d), .46 + .46 * d + fold(x) * 1.6 + pages, -.4 + .8 * d, STILL, (rim < .28 ? 1.2 : line ? 1.05 : .2) * (d < .3 && rim > .16 ? .35 : 1));
      }
      stamp(n * .36, GROW, c => {
        const hut = (x, y, k) => { shape(c, [[x - .15 * k, y - .17 * k], [x, y - .31 * k], [x + .15 * k, y - .17 * k]]); c.fillRect(x - .11 * k, y - .17 * k, .22 * k, .17 * k); };
        hut(-.68, .42, 1.15); hut(-.34, .42, 1.6); hut(.56, .42, 1.45); hut(.86, .4, 1);
        c.fillRect(.2, -.05, .06, .53); shape(c, [[.12, .0], [.34, .0], [.23, -.12]]); shape(c, [[.14, .14], [.32, .14], [.23, .04]]);
        for (const [x, k] of [[-.46, 1], [-.84, .8], [.4, .9], [.7, 1.1]]) { c.lineWidth = .015; c.stroke(new Path2D(`M${x} .5V${.5 - .2 * k}`)); oval(c, x, .5 - .28 * k, .075 * k, .11 * k); }
        c.globalCompositeOperation = 'destination-out'; c.fillRect(-.385, .24, .09, .1); c.fillRect(.52, .26, .08, .09);
      }, {z: .05, gain: 1.6, edge: .72});
      stamp(n * .07, GROW, c => { at(c, .02, .56, .27, false, k => { side(k); limb(k); }); at(c, .11, .56, .25, true, front); at(c, -.14, .57, .17, false, front); }, {z: .2, gain: 1.9});
      for (const [x, y] of [[-.34, .29], [.56, .305]]) glow(n * .018, x, y, .045, .08, GROW);
    },
    // One hundred and eight, counted.
    people(n) {
      for (let i = 0; i < 108; i++) {
        const r = sqrt((i + .5) / 108), a = i * 2.39996, x = r * cos(a) * 1.13, d = r * sin(a);
        const k = .2 * (1 + .36 * d), y = .22 + .66 * d, lit = i % 9 === 0;
        for (let j = 0; j < n * .86 / 108; j++) {
          const v = random();
          let px, py;
          if (v < .2) { const b = random() * tau, q = sqrt(random()) * .1; px = q * cos(b); py = -.88 + q * 1.15 * sin(b); }
          else { py = -.76 * random(); const w = py < -.66 ? .13 : .16 - .06 * (1 + py); px = (random() < .5 ? (random() < .5 ? -1 : 1) : random() * 2 - 1) * w; }
          put(x + px * k, y + py * k, d * .5, CROWD, (.7 + .55 * (d + 1) / 2) * (.5 + .7 * random()), lit);
        }
      }
      for (let i = 0; i < n * .14; i++) {
        const k = floor(random() * 108), a = k * 2.39996, r = sqrt((k + .5) / 108), k2 = min(107, k + [5, 8, 13][floor(random() * 3)]), a2 = k2 * 2.39996, r2 = sqrt((k2 + .5) / 108), t = random();
        const x = r * cos(a) + (r2 * cos(a2) - r * cos(a)) * t, d = r * sin(a) + (r2 * sin(a2) - r * sin(a)) * t;
        put(x * 1.13, .23 + .66 * d, d * .5, STILL, .5);
      }
    },
    // He listens. Across from him is someone who is also you.
    dialogue(n, photo) {
      const N = 260;
      const tile = document.createElement('canvas');
      tile.width = tile.height = N;
      const ctx = tile.getContext('2d', {willReadFrequently: true});
      ctx.drawImage(photo, 0, 0, N, N);
      const px = ctx.getImageData(0, 0, N, N).data, body = new Float32Array(N * N), tone = new Float32Array(N * N);
      for (let i = 0; i < N * N; i++) {
        const r = px[4 * i], b = px[4 * i + 2], l = .213 * r + .715 * px[4 * i + 1] + .072 * b;
        body[i] = max(0, min(1, max((163 - l) / 52, (r - b - 13) / 25))); tone[i] = l / 255;
      }
      const cells = [];
      for (let y = 24; y < N - 4; y++) for (let x = 4; x < N - 4; x++) {
        const i = y * N + x;
        if (hypot(x / N - .5, y / N - .5) > .49 || body[i] < .3) continue;
        const rim = max(0, body[i] - min(body[i - 4], body[i + 4], body[i - 4 * N], body[i + 4 * N]));
        cells.push([x / N, y / N, .1 + 1.5 * max(0, tone[i] - .16) + rim * 1.1, rim]);
      }
      const place = (count, flip, choose, gain) => {
        for (let k = 0, guard = 0; k < count && guard < count * 60; guard++) {
          const [x, y, light, rim] = cells[floor(random() * cells.length)];
          if (random() > choose(light, rim)) continue;
          const X = -1.3 + (x + random() / N) * 1.62;
          const Y = -.72 + (y + random() / N) * 1.62 + (flip ? .008 * bell() : 0);
          put(flip ? -X : X, Y, .1 * sin(x * 5) + .03 * bell(), BODY, gain * (.4 + min(1.4, light))); k++;
        }
      };
      place(n * .56, false, l => l, 1.05);
      place(n * .37, true, (l, rim) => rim * .95 + .028, 1);
      glow(n * .045, 0, -.13, .045, .1);
    },
    era(n) {
      const wall = h => .055 + .62 * abs(h) ** 1.55;
      for (let i = 0; i < n * .56; i++) {
        const h = random() * 2 - 1, a = random() * tau, r = wall(h);
        put(r * cos(a), h * .88, r * sin(a), SPIN, .5 + .5 * random());
      }
      for (let i = 0; i < n * .12; i++) {
        const a = random() * tau, r = .7 * (random() < .5 ? 1 : sqrt(random())), s = random() < .5 ? -1 : 1;
        put(r * cos(a), s * .9, r * sin(a), SPIN, 1.2);
      }
      for (let i = 0; i < n * .28; i++) {
        const top = random() < .42, a = random() * tau;
        const h = top ? -.45 * random() : .88 - .42 * random() ** 1.7;
        const r = (top ? wall(h) * .9 : .6 * (1 - (.88 - h) / .44)) * sqrt(random());
        put(r * cos(a), h * .88, r * sin(a), SPIN, .85, true);
      }
      for (let i = 0; i < n * .04; i++) put(.012 * bell(), -.02, .62, SAND, 1.7, true);
    }
  };

  /* Where each page pivots, and how he walks on it.
     axis = centre x, centre y, tilt, turns; hip = x, y, pace. */
  const poses = {
    chicago: {axis: [-.62, -.02, 0, 0]},
    stairs: {hip: [.02, .325 - .52 * .33, 1.728]},
    coin: {axis: [0, -.2, .1, .5]},
    bridge: {hip: [-0.747, 0.430 - .32 * .33, 3.1]},
    galaxy: {axis: [0, -.24, 1.02, .1]},
    silence: {axis: [0, .12, 0, 0]}, release: {axis: [0, .12, 0, 0]},
    home: {hip: [-.8, .66 - .5 * .33, 2.5]},
    circle: {axis: [0, .28, 0, 0]},
    forest: {axis: [0, .84, 0, 0]}, book: {axis: [0, .6, 0, 0]},
    era: {axis: [0, 0, .2, .16]}
  };
  const zones = {
    1: ['one', 'chicago', 'stairs', 'coin', 'bridge'],
    2: ['two', 'galaxy', 'silence', 'shadow', 'comedy', 'release'],
    3: ['three', 'home', 'circle'],
    9: ['salon', 'forest'], 10: ['voice', 'studio'], 11: ['book', 'people'], 12: ['dialogue'], 13: ['era']
  };
  const cache = new Map();

  // Shuffled, so any prefix of the cloud is the whole picture with fewer grains.
  function build(name, count, photo) {
    const key = name;
    if (cache.has(key)) return cache.get(key);
    out = [];
    state = 9176 + name.length * 977 + name.charCodeAt(0) * 31;
    pages[name](count, photo);
    const total = floor(out.length / 4), data = new Float32Array(count * 4);
    const order = Uint32Array.from({length: total}, (_, i) => i);
    for (let i = total - 1; i > 0; i--) {
      const j = floor(random() * (i + 1)), k = order[i];
      order[i] = order[j]; order[j] = k;
    }
    for (let i = 0; i < count; i++) {
      const j = order[i % total] * 4;
      data[4 * i] = out[j]; data[4 * i + 1] = out[j + 1]; data[4 * i + 2] = out[j + 2];
      data[4 * i + 3] = i < total ? out[j + 3] : out[j + 3] * 0 + .01;
    }
    out = null;
    const {axis = [0, 0, 0, 0], hip = [0, 0, 0]} = poses[name] || {};
    const page = {name, data, axis, hip};
    cache.set(key, page);
    return page;
  }
  return {zones, build};
})();
