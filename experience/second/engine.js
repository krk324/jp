// 意識で世界を共同創造した日。 One long shot again. `s` is the chapter plus how far into
// it the reader has scrolled, and everything below is a function of it.
import * as shaders from './shaders.js?v=0b164128ea03';
import * as forms from './forms.js?v=c1c5ff44a87c';

const {min, max, abs, sin, cos, PI, sqrt, exp, floor, round} = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
const step = (a, b, x) => ease(clamp((x - a) / (b - a)));
const page = document.documentElement, $ = id => document.getElementById(id);
const canvas = $('space'), futon = $('futon'), story = $('story');

// Values along the story: [where, value, where, value, ...], eased in between.
function along(s, k) {
  if (s <= k[0]) return k[1];
  for (let i = 2; i < k.length; i += 2) if (s < k[i]) {
    const t = ease((s - k[i - 2]) / (k[i] - k[i - 2])), a = k[i - 1], b = k[i + 1];
    return Array.isArray(a) ? a.map((v, j) => mix(v, b[j], t)) : mix(a, b, t);
  }
  return k[k.length - 1];
}

/* ── 何が、いつ起きるか ───────────────────────────── */
const NONE = 0, SKIN = 1, SOUND = 2, ROOM = 3, WORD = 4, DRIFT = 5, ANCHOR = 6, SPEECH = 7, RAIN = 8, LIGHTS = 9, WEB = 10, TWO = 11, PEOPLE = 12;
// [form, from, until it has fully arrived]
const cast = [[NONE, 0, 0], [SKIN, 1.86, 1.87], [SOUND, 2.385, 2.44], [ROOM, 2.565, 2.61], [NONE, 2.865, 2.87], [WORD, 3.02, 3.03], [DRIFT, 3.985, 4.03],
  [NONE, 4.245, 4.25], [ANCHOR, 4.985, 4.99], [NONE, 5.425, 5.43], [PEOPLE, 5.99, 5.995], [NONE, 6.535, 6.54], [PEOPLE, 6.70, 6.705], [SPEECH, 6.99, 7.0], [NONE, 7.96, 7.97],
  [DRIFT, 9.0, 9.04], [RAIN, 9.20, 9.32], [NONE, 9.645, 9.655], [LIGHTS, 9.99, 10.06], [NONE, 10.74, 10.75], [WEB, 11.985, 12.0], [TWO, 12.97, 13.10], [NONE, 13.97, 13.99], [PEOPLE, 14.985, 14.99], [PEOPLE, 15.975, 15.98]];
const grey = [.600, .628, .655], none3 = [0, 0, 0];
const track = {
  mask: [1.42, 0, 1.78, 1, 1.90, 1, 1.91, 0],
  lids: [4.24, 0, 4.245, 1, 4.255, 1, 4.33, 0, 4.955, 0, 4.985, 1, 5.0, 1, 5.005, 0, 5.40, 0, 5.425, 1, 5.44, 1, 5.50, 0, 5.955, 0, 5.99, 1, 6.03, 1, 6.075, 0, 6.255, 0, 6.28, 1, 6.30, 1, 6.335, 0, 6.505, 0, 6.535, 1, 6.545, 1, 6.55, 0,
    6.96, 0, 6.985, 1, 7.0, 1, 7.005, 0, 13.93, 0, 13.98, 1, 14.0, 1, 14.10, .30, 14.36, 0, 14.93, 0, 14.98, 1, 15.01, 1, 15.09, .1, 15.12, .5, 15.16, 0, 15.945, 0, 15.972, 1, 15.982, 1, 15.998, 0],
  off: [2.775, 0, 2.865, 1, 2.868, 0],
  haze: [.12, 1, .85, 0],
  blur: [1.3, 0, 1.78, 2.6, 4.25, 3.5, 4.40, 0, 5.43, 5.4, 5.50, 5.4, 5.565, 2.6, 5.62, 4.6, 5.70, 1.6, 5.755, 3.6, 5.83, .3, 5.875, 1.6, 5.94, 0, 6.03, 2.4, 6.09, 0, 6.30, 2.4, 6.35, 0, 14.0, 4.6, 14.42, .2, 15.0, 4, 15.18, 0],
  vivid: [4.25, .22, 4.6, .22, 5.5, 0, 14, -.18, 15, 0],
  expo: [1, 1, 1.7, .9, 4.25, 1.7, 4.42, .98, 4.95, .92, 5.43, 1.25, 5.8, 1, 6.06, 1.5, 6.12, .95, 6.31, 1.5, 6.37, .95, 6.7, 1, 14.0, 1.25, 14.4, .74, 14.95, .84, 15.02, 1.4, 15.2, .60, 15.5, .50, 15.72, .66, 15.97, .74, 15.98, 1],
  cycle: [4.51, 0, 4.57, 1, 4.86, 1, 4.95, .6],
  sun: [4.50, .25, 4.58, .75, 4.95, 8.25],
  nest: [4.70, 0, 4.76, 1, 4.985, 1, 4.99, 0],
  dive: [4.72, 0, 4.98, 3.4, 4.985, 3.4, 4.99, 0],
  virt: [15.52, 0, 15.74, .55, 15.972, .74, 15.98, .30],
  siren: [14.05, 0, 14.2, .5, 14.45, .55, 14.66, 0],
  sway: [4.25, .3, 4.5, 0, 5.43, 1, 5.94, 0, 6.03, .35, 6.5, .35, 14, .5, 14.4, 0],
  numb: [2.20, 0, 2.375, 1],
  hushed: [2.44, 0, 2.535, 1],
  falling: [2.665, 0, 2.86, 1],
  arrive: [1.86, 0, 2.02, 1, 2.56, 1, 2.566, 0, 2.62, 1, 2.9, 1, 3.05, 0, 3.17, 1, 3.38, 1, 3.47, 0, 4.98, 0, 5.0, .02, 5.14, 1, 6.98, 0, 7.08, 1, 11.98, 0, 12.07, 1],
  push: [3.70, 0, 3.96, 1],
  taut: [5.10, 0, 5.24, 1],
  crumble: [7.33, 0, 7.62, .8, 7.70, .8],
  shout: [7.655, 0, 7.72, .45, 7.90, 1],
  // In the other worlds they are only shapes. Here they are the ones he knows.
  kin: [14.89, 0, 14.9, 1, 15.94, 1, 15.975, 0],
  shake: [7.655, 0, 7.72, 1, 7.90, 1.4, 7.97, 0, 12.24, 0, 12.44, .55, 12.50, .75, 12.525, 0],
  flash: [7.86, 0, 7.955, 1, 7.97, 1, 8.10, 0, 10.62, 0, 10.72, 1, 10.96, 1, 11.03, 0, 12.50, 0, 12.52, .55, 12.60, 0],
  cold: [7.95, 0, 8.05, 1, 8.92, 1, 9.0, 0],
  warmth: [9.42, 0, 9.60, 1],
  melt: [9.79, 0, 9.96, 1],
  rockShow: [9.65, 0, 9.70, 1, 9.97, 1, 10.03, 0],
  join: [10.06, 0, 10.52, 1],
  birth: [10.50, 0, 10.74, 1],
  cityShow: [11.345, 0, 11.35, 1, 11.93, 1, 11.985, 0],
  close: [11.52, 0, 11.76, 1],
  warm: [11.76, 0, 11.92, 1],
  burden: [12.05, 0, 12.48, 1],
  release: [12.50, 0, 12.80, 1],
  bloom: [1.86, 0, 2, .5, 2.8, .5, 3, .4, 4.2, .5, 4.24, 0, 4.985, 0, 5, .7, 5.4, .7, 5.42, 0, 6.985, 0, 7, .35, 7.9, .7, 7.97, 0, 9, .4, 9.6, .7, 9.66, .25, 9.95, .4, 10.05, .8, 10.7, .9, 11, .10, 11.35, .14, 11.9, .5, 12, .55, 13.9, .6, 13.98, 0, 15.02, 0, 15.2, .75, 15.55, .95, 15.8, .5, 15.95, .25, 16, .25],
  veil: [9.58, 0, 9.645, .9, 9.66, .9, 9.72, 0, 9.95, 0, 9.99, .8, 10.07, 0, 12.96, .0, 13.0, .5, 13.1, 0],
  split: [1.2, 0, 1.7, .4, 2.6, .2, 2.78, 1.2, 2.87, .1, 3.6, .1, 3.9, .8, 4.2, 0, 5, 0, 5.43, .7, 5.94, 0, 7.6, .3, 7.9, 3.2, 8, .1, 9, .3, 11.4, .1, 12.45, 1.6, 12.6, .3, 15.5, .1, 15.8, .7, 16, .2],
  blackout: [2.868, 0, 2.869, 1, 3.01, 1, 3.06, 0, 3.95, 0, 3.985, 1, 3.99, 1, 4.04, 0, 5.985, 0, 5.99, 0],
  pace: [2.5, 1, 2.8, 1.6, 3, 1, 4.1, .5, 5, 1, 7.6, 1.2, 7.9, 1.5, 8.1, 1, 12.4, 1.3, 12.6, .8, 13, 1],
  gazeY: [0, .50, 1.4, .47, 4.25, .40, 4.50, .575, 5, .575, 5.43, .56, 14, .50, 14.5, .575, 15, .50],
  gazeX: [0, .50, 1.4, .53, 4.25, .48, 14, .49, 15, .47, 15.95, .47],
  zoom: [0, 1.05, 1.5, 1.16, 1.78, 1.24, 4.25, 1.12, 4.5, 1.05, 5.43, 1.12, 5.95, 1.05, 6, 1.05, 14, 1.12, 14.9, 1.06, 15, 1.13, 15.9, 1.05],
  dolly: [0, 0, 1.5, .10, 1.78, .16, 4.25, .06, 4.5, 0, 5.43, .08, 5.95, 0, 14, .05, 15, .10, 15.9, .02],
  top: [1.85, none3, 2, [.012, .013, .020], 2.86, [.004, .005, .010], 3.1, [.010, .012, .022], 4, [.003, .004, .008], 5, [.006, .006, .010], 6.9, none3, 7.0, [.020, .024, .044], 7.9, [.09, .08, .09], 7.965, grey, 8.9, [.560, .588, .615], 9.02, [.012, .016, .030],
    9.3, [.055, .085, .150], 9.45, [.05, .08, .145], 9.62, [.30, .16, .09], 9.7, [.01, .01, .012], 10, [.020, .018, .026], 10.5, [.12, .075, .045], 10.75, [1, .98, .94], 11.0, [.95, .95, .95], 11.36, [.86, .89, .92], 11.76, [.80, .84, .88], 11.94, [1, .82, .62],
    12.0, [.016, .018, .030], 12.45, [.055, .016, .014], 12.52, [.030, .026, .040], 12.9, [.020, .026, .046], 13.1, [.070, .036, .020], 13.9, [.085, .048, .026]],
  low: [1.85, none3, 2, [.004, .004, .008], 4, none3, 5, [.010, .005, .004], 6.9, none3, 7.0, [.006, .008, .018], 7.9, [.05, .04, .05], 7.965, [.520, .550, .580], 8.9, [.470, .500, .530], 9.02, [.004, .006, .014],
    9.3, [.012, .022, .050], 9.45, [.012, .022, .05], 9.62, [.14, .060, .035], 9.7, none3, 10, [.008, .007, .012], 10.5, [.06, .035, .022], 10.75, [1, .95, .88], 11.0, [.95, .95, .95], 11.36, [.78, .82, .86], 11.76, [.70, .75, .80], 11.94, [.98, .70, .46],
    12.0, [.006, .007, .014], 12.45, [.025, .006, .006], 12.52, [.012, .010, .020], 12.9, [.006, .010, .022], 13.1, [.022, .011, .008], 13.9, [.030, .016, .010]],
  glow: [1.86, none3, 2.05, [.020, .022, .032], 2.8, [.01, .012, .02], 3.05, none3, 3.2, [.030, .034, .052], 3.9, none3, 5, none3, 5.2, [.13, .040, .016], 5.4, [.13, .04, .016], 7, [.02, .025, .04], 7.9, [.5, .45, .42], 7.96, none3, 9.3, [.05, .08, .13], 9.45, [.06, .09, .14], 9.62, [.50, .24, .10], 9.66, none3,
    10, [.02, .018, .02], 10.3, [.22, .14, .08], 10.56, [.95, .70, .44], 10.75, none3, 11.99, none3, 12.45, [.22, .045, .02], 12.52, [.30, .20, .14], 12.7, [.03, .04, .06], 13.1, [.16, .085, .038], 13.6, [.24, .135, .06], 13.95, [.3, .18, .09]],
  smileA: [13.36, 0, 13.42, 1], smileB: [13.45, 0, 13.52, 1],
  madeA: [13.02, .15, 13.2, 1], madeB: [13.02, .05, 13.30, 1]
};

/* 世界線。 Photograph coordinates. The first one is the room as it was. */
const P = (x, y, tall, pose = 0, yaw = 0, light = 0, near = .30) => ({x: x / 1500, y: y / 2000, m: tall / 2000, pose, yaw, light, near});
const base = {chair: [520, 925, 1], a: [50, 1452, 1.15, 0], b: [850, 1440, 1.15, 1], mug: [1195, 1302], people: []};
const seatL = P(292, 1548, 610, 0, .10, .5), seatR = P(1078, 1540, 610, 0, -.12, -.5);
const worlds = [base,
  {chair: [560, 925, 1], a: [96, 1462, 1.15, 0], b: [742, 1470, 1.18, 1], mug: [1260, 1302], people: [P(330, 1562, 612, 0, .3, .5), P(978, 1580, 620, 0, -.35, -.5), P(1415, 1498, 545, 1, -.7, -.7), null]},
  {chair: [430, 925, 1], a: [330, 1490, 1.24, 1], b: [990, 1430, 1.10, 0], mug: [640, 1302], people: [P(566, 1600, 640, 0, .0, .4), P(118, 1478, 520, 1, .8, .7), P(1222, 1525, 600, 0, -.5, -.5), null]},
  {chair: [640, 925, 1], a: [180, 1440, 1.1, 1], b: [620, 1520, 1.3, 0], mug: [880, 1302], people: [P(1330, 1560, 620, 0, -.6, -.6), P(880, 1640, 660, 0, .2, -.2), null, null]},
  {chair: [500, 925, 1], a: [-60, 1500, 1.25, 0], b: [1010, 1500, 1.25, 1], mug: [1210, 1302], people: [P(700, 1498, 545, 1, .1, .2), P(200, 1610, 640, 0, .5, .6), P(1250, 1606, 640, 0, -.3, -.6), P(1040, 1490, 540, 1, -.4, -.4)]},
  {chair: [585, 925, 1], a: [420, 1446, 1.1, 0], b: [905, 1446, 1.1, 0], mug: [560, 1302], people: [P(660, 1540, 600, 0, 1.2, .1), P(1130, 1540, 600, 0, -1.2, -.1), null, null]},
  {chair: [455, 925, 1], a: [30, 1452, 1.15, 1], b: [860, 1560, 1.35, 1], mug: [1020, 1302], people: [P(1120, 1672, 680, 0, 2.8, 0), P(400, 1495, 540, 1, .3, .4), null, null]},
  {chair: [610, 925, 1], a: [110, 1470, 1.2, 0], b: [800, 1450, 1.15, 1], mug: [1230, 1302], people: [null, null, P(1040, 1556, 615, 0, -.1, -.5), null]}
];
// The room they all came back to: the one with the futons.
const home = [P(548, 1172, 306, 2, 2.75, -.8, .20), P(574, 1146, 296, 2, -.42, -.8, .12), P(352, 1088, 246, 1, .5, -.8, .12), P(760, 1118, 268, 0, -.6, -.7, .18)];
const END = 15.98; // from here on, the room is only a picture of a room
const BLINK = .0445, AGE = .0565;
function worldAt(s, now) {
  if (s >= END) return [0, 3, 5, 7, 2, 6][floor(now / 7) % 6];
  if (s < 6.29) return 1;
  if (s < 6.6) return 2;
  return 3 + min(4, max(0, floor((s - 6.70) / BLINK))) % 5;
}
const blink = (s, from, each, to) => { if (s < from || s > to) return 0; const f = ((s - from) / each) % 1; return 1 - ease(clamp(f / .26)) * ease(clamp((1 - f) / .20)); };

/* ── 言葉 ─────────────────────────────────────── */
const chapters = [...document.querySelectorAll('.chapter')].map(el => ({
  el, top: 0, height: 1,
  words: [...el.querySelectorAll('.say')].map(w => ({el: w, at: w.dataset.at.split(' ').map(Number), on: -1, left: w.classList.contains('left'), dark: w.classList.contains('ink')}))
}));
const last = chapters.length - 1;
const stills = [0, 3.32, 6.93, 12.93, ...chapters.flatMap((c, i) => c.words.map(w => i + (w.at[0] + w.at[1]) / 2)), last].sort((a, b) => a - b);
let vw = 1, vh = 1;
function measure() {
  vw = innerWidth; vh = canvas.clientHeight || innerHeight;
  for (const c of chapters) { c.top = c.el.offsetTop + story.offsetTop; c.height = c.el.offsetHeight; }
}
function place() {
  const y = scrollY;
  for (let i = last; i >= 0; i--) if (y >= chapters[i].top - 1) return min(last, i + clamp((y - chapters[i].top) / chapters[i].height));
  return 0;
}
function speak(s) {
  const i = min(last, floor(s)), f = s - i;
  chapters.forEach((c, j) => {
    for (const w of c.words) {
      const [a, b] = w.at, on = j === i ? min(ease(clamp((f - a) / .035)), ease(clamp((b - f) / .035))) : 0;
      if (abs(on - w.on) < .002) continue;
      w.on = on;
      w.el.style.setProperty('--on', on.toFixed(3));
    }
  });
  page.style.setProperty('--p', (s / last).toFixed(4));
  page.style.setProperty('--end', step(last - .06, last - .004, s).toFixed(3));
  page.classList.toggle('light', s < .7 || (s > 7.93 && s < 8.97) || (s > 10.66 && s < 11.03) || (s > 11.345 && s < 11.97));
  page.classList.toggle('gone', (s > 2.80 && s < 3.02) || (s > 3.96 && s < 4.22));
}

/* ── 描くための道具 ──────────────────────────────── */
let gl, view = {}, ready = false;
function program(vs, fs) {
  const p = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, text); gl.compileShader(sh); gl.attachShader(p, sh);
  }
  gl.linkProgram(p);
  return {p, sets: null};
}
// Send only the values the program really has, by the type it says they are.
function use(prog, values) {
  gl.useProgram(prog.p);
  if (!prog.sets) {
    prog.sets = {};
    for (let i = 0, n = gl.getProgramParameter(prog.p, gl.ACTIVE_UNIFORMS); i < n; i++) {
      const {name, type} = gl.getActiveUniform(prog.p, i), at = gl.getUniformLocation(prog.p, name);
      prog.sets[name.replace('[0]', '')] = {
        [gl.FLOAT]: v => gl.uniform1f(at, v), [gl.FLOAT_VEC2]: v => gl.uniform2fv(at, v),
        [gl.FLOAT_VEC3]: v => gl.uniform3fv(at, v), [gl.FLOAT_VEC4]: v => gl.uniform4fv(at, v),
        [gl.INT_VEC2]: v => gl.uniform2iv(at, v), [gl.SAMPLER_2D]: v => gl.uniform1i(at, v)
      }[type];
    }
  }
  for (const k in prog.sets) if (values[k] !== undefined) prog.sets[k](values[k]);
}
function buffer(slot, data, size, type) {
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(slot);
  gl.vertexAttribPointer(slot, size, type || gl.FLOAT, !!type, 0, 0);
}
function picture(unit, source, mip) {
  const t = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  if (mip) gl.generateMipmap(gl.TEXTURE_2D);
}
// Which texture sits where.
const BED = 0, WORLD = 1, SPILL = 2, DEPTH = 3, BARE = 4, WHOLE = 5, THINGS = 6, SCRATCH = 7;

const small = min(screen.width, screen.height) < 600;
const N = small ? 44000 : 96000;
const counts = {[NONE]: 0, [SKIN]: N, [SOUND]: small ? 9000 : 20000, [ROOM]: N, [WORD]: small ? 20000 : 44000, [DRIFT]: 7000, [ANCHOR]: small ? 14000 : 26000,
  [SPEECH]: N, [RAIN]: small ? 16000 : 34000, [LIGHTS]: small ? 30000 : 64000, [WEB]: N, [TWO]: N, [PEOPLE]: N};
const progs = {}, arrays = {};
let deep, samples = 0, scale = 1, wide = 1;

function setup() {
  gl = canvas.getContext('webgl2', {alpha: false, antialias: false, powerPreference: 'high-performance'});
  if (!gl) return false;
  deep = !!gl.getExtension('EXT_color_buffer_float');
  const S = shaders;
  for (const k of ['field', 'plate', 'land', 'rock', 'soften', 'eye']) progs[k] = program(S.quad, S[k]);
  progs.grains = program(S.grains, S.grainInk); progs.things = program(S.things, S.thingInk); progs.city = program(S.city, S.cityInk);
  arrays.quad = gl.createVertexArray();
  arrays.grains = gl.createVertexArray(); gl.bindVertexArray(arrays.grains);
  buffer(0, forms.seeds(N), 4);
  for (let i = 1; i < 10; i++) gl.vertexAttrib4f(i, 0, 0, 0, 0);
  gl.bindVertexArray(null);
  picture(BED, futon, true);
  for (const u of [DEPTH, BARE, WHOLE, THINGS]) picture(u, new ImageData(1, 1));
  samples = min(small ? 2 : 4, gl.getParameter(gl.MAX_SAMPLES));
  for (const k in progs) if (!gl.getProgramParameter(progs[k].p, gl.LINK_STATUS)) {
    const p = progs[k].p;
    console.error(k, gl.getProgramInfoLog(p), ...gl.getAttachedShaders(p).map(sh => gl.getShaderInfoLog(sh)));
    return false;
  }
  return true;
}
function target(w, h) {
  const f = {w, h, fb: gl.createFramebuffer(), tex: gl.createTexture()};
  gl.activeTexture(gl.TEXTURE0 + SCRATCH); gl.bindTexture(gl.TEXTURE_2D, f.tex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, deep ? gl.RGBA16F : gl.RGBA8, w, h);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, f.fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, f.tex, 0);
  return f;
}
// A sheet with depth, and with finer edges when something straight is on it.
function depthOn(f, many) {
  const key = many ? 'fine' : 'plain';
  if (f[key]) return f[key];
  const fb = gl.createFramebuffer(), d = gl.createRenderbuffer(); f.bits = f.bits || [];
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.bindRenderbuffer(gl.RENDERBUFFER, d);
  if (many) {
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, f.w, f.h);
    const c = gl.createRenderbuffer(); f.bits.push(c);
    gl.bindRenderbuffer(gl.RENDERBUFFER, c);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, deep ? gl.RGBA16F : gl.RGBA8, f.w, f.h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c);
  } else {
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, f.w, f.h);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, f.tex, 0);
  }
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
  f.bits.push(d);
  return f[key] = fb;
}
function discard(f) {
  if (!f) return;
  gl.deleteTexture(f.tex);
  for (const k of ['fb', 'plain', 'fine']) if (f[k]) gl.deleteFramebuffer(f[k]);
  for (const r of f.bits || []) gl.deleteRenderbuffer(r);
}
function resize() {
  measure();
  if (!gl) return;
  const dpr = min(devicePixelRatio || 1, small ? 2 : 1.75) * scale;
  const w = max(2, round(vw * dpr)), h = max(2, round(vh * dpr));
  if (view.w === w && view.h === h) return;
  canvas.width = w; canvas.height = h;
  for (const f of [view.world, view.s1, view.s2]) discard(f);
  view = {w, h, world: target(w, h), s1: target(max(2, w >> 2), max(2, h >> 2)), s2: target(max(2, w >> 2), max(2, h >> 2))};
  wide = w / h;
  view.aspect = wide > 1 ? [wide, 1] : [1, 1 / wide];
  view.lens = [1 / view.aspect[0], 1 / view.aspect[1]];
}

/* ── 一枚の絵 ───────────────────────────────────── */
const looks = [0, 0];
const INNER = [398 / 1500, 531 / 2000, .4227, 0];
// Where the frame falls on the photograph.
function aimAt(v, frame, x, y, zoom) {
  const a = wide * frame[0] / frame[1], hx = a > .75 ? .5 : .5 * a / .75, hy = a > .75 ? .5 * .75 / a : .5;
  v.frame = frame; v.halfs = [hx / zoom, hy / zoom];
  v.mid = [clamp(x, v.halfs[0] + .012, 1 - v.halfs[0] - .012), clamp(y, v.halfs[1] + .012, 1 - v.halfs[1] - .012)];
  v.sharp = max(0, Math.log2(v.halfs[0] * 2 * 1500 / (view.w * frame[0])) - .25);
}
const fill = [1, 1, 0, 0], open = [0, 0, 1, 1];
function draw(s, time, flow, breath, now = 0) {
  const v = {time, flow, breath, beat: time * .92};
  for (const k in track) v[k] = along(s, track[k]);
  const tall = wide < .85, climb = max(0, scrollY - chapters[last].top) / vh;
  let f = 0;
  while (f < cast.length - 1 && s >= cast[f + 1][1]) f++;
  const [form, from, until] = cast[f], t = f ? clamp((s - from) / max(.001, until - from)) : 1;
  const was = f ? cast[f - 1][0] : NONE, moving = t < 1;
  v.form = moving ? [was, form] : [form, NONE];
  v.turn = moving ? max(.0001, t) : 0;
  v.most = [counts[v.form[0]], counts[v.form[1]]];
  const count = ready ? max(...v.most) : s < 5 && form === DRIFT ? counts[DRIFT] : 0;
  Object.assign(v, {aspect: view.aspect, lens: view.lens, res: [view.w, view.h], world: WORLD, spill: SPILL, depth: DEPTH, atlas: THINGS, gaze: looks, tall: tall ? 1 : 0, tint: [1, 1, 1], show: 1, inner: INNER, day: 1});
  v.density = sqrt(96000 / N) * (tall ? .84 : 1);
  v.lids = max(v.lids, blink(s, 6.70, BLINK, 6.70 + BLINK * 6), blink(s, 11.03, AGE, 11.03 + AGE * 5.6));
  v.selfAt = [.16 * sin(time * .21), .10 * sin(time * .29 + 1), 0];
  if (s >= 4.98) v.selfAt = [v.selfAt[0] * .4, tall ? .62 : .46, 0];
  v.lamp = [0, 0, .9, .5];
  if (s > 4.9 && s < 5.5) v.lamp = [0, -1.5 * view.aspect[1], .75 + .06 * exp(-((time * .92) % 1) * 5), .5];
  if (s > 9.9 && s < 11) v.lamp = [0, tall ? -.25 : 0, mix(.3, .95, v.join) + v.birth, .6];
  if (s > 12.9 && s < 14) v.lamp = [0, -.05, .75, .7];
  if (s >= END) { v.top = v.low = [.010, .011, .016]; v.glow = none3; }
  v.cam = [looks[0] * .010, -looks[1] * .008];
  const calm2 = s > 4.5 && s < 4.98; if (calm2) v.cam = [v.cam[0] * .3, v.cam[1] * .3];

  /* Which room, seen how. */
  const bed = s < 1.9 || (s >= 15 && s < END), glass = !bed && ((s > 4.24 && s < 4.99) || (s > 5.42 && s < 5.99) || (s > 6 && s < 6.538) || (s > 6.695 && s < 6.99) || (s > 13.975 && s < 15) || s >= END);
  const moved = (s > 6 && s < 7) || s >= END, world = worlds[worldAt(s, now)];
  let frame = fill, x = v.gazeX, y = v.gazeY, zoom = v.zoom;
  if (s >= END) {
    frame = tall ? [.86, .40, 0, .36 + climb * 2] : [clamp(.40, 0, .62 / wide * 1.05), .62, -.50, 0];
    x = .49; y = .62; zoom = 1.02;
    // It blinks, and it is the next one.
    const p = (now / 7) % 1; v.expo *= still ? 1 : ease(clamp(p / .02)) * ease(clamp((1 - p) / .015));
  }
  if (moved) { v.who = new Float32Array(16); v.how = new Float32Array(16); }
  aimAt(v, frame, x, y, zoom);
  const put = (all, on) => { const some = all.filter(Boolean), list = all.map((p, i) => p || some[i % some.length]); v.who = new Float32Array(16); v.how = new Float32Array(16);
    list.forEach((p, i) => { if (p) { v.who.set([p.x, p.y, p.m, on], i * 4); v.how.set([p.pose, p.yaw + .04 * sin(time * .4 + i), p.light, p.near], i * 4); } }); };
  if (moved) put(world.people, 1);
  if (bed && s > 14) {
    put(home, 1);
    // 抱きついた。
    const near = step(15.30, 15.42, s); v.who[0] += (1 - near) * -.075; v.how[1] += (1 - near) * -.5;
  }
  if (form === TWO || was === TWO) { v.who = new Float32Array(16); v.how = new Float32Array([v.smileA, v.madeA, 0, 0, v.smileB, v.madeB, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]); }

  // Room for the words, on the side where they are.
  const q = [0, 0];
  if (bed || glass || form === ROOM || (s > 11 && s < 11.34)) for (const w of chapters[min(last, floor(s))].words) if (!w.dark) q[w.left ? 0 : 1] = max(q[w.left ? 0 : 1], w.on);
  let q2 = [0, 0];
  if (s > 11.34 && s < 11.97) for (const w of chapters[11].words) if (w.dark) q2[w.left ? 0 : 1] = max(q2[w.left ? 0 : 1], w.on);
  v.pale = tall ? [0, 0, .62 * max(...q2)] : [.72 * q2[0], .72 * q2[1], 0];
  v.quiet = tall ? [0, 0, .58 * max(...q)] : [.66 * q[0], .66 * q[1], 0];
  // Where the room breaks into bright dots, the last words need a darker wall behind them.
  if (s > 15.6 && s < 16) v.quiet = tall ? [0, .86 * q[1], .52 * q[1]] : [0, 1.12 * q[1], 0];
  if (s > 4.74 && s < 5) v.quiet = tall ? [0, .62 * q[1], .60 * q[1]] : [0, .86 * q[1], 0];

  const city = v.cityShow > .002;
  gl.bindFramebuffer(gl.FRAMEBUFFER, depthOn(view.world, city));
  gl.viewport(0, 0, view.w, view.h);
  gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
  gl.bindVertexArray(arrays.quad);
  const cover = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
  use(progs.field, v); cover();
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  if (bed) { v.photo = BED; v.chan = [1, 0]; use(progs.plate, v); cover(); }
  if (glass) {
    v.photo = moved ? BARE : WHOLE; v.chan = [0, 1]; use(progs.plate, v); cover();
    if (moved) {
      const thing = (cut, x, y, w, h, near, clip, extra) => {
        const u = {...v, cut: [cut[0] / 960, cut[1] / 512, cut[2] / 960, cut[3] / 512], near, clip, flip: 0, mode: 0, band: 0, blur: max(0, v.sharp + v.blur - .4), ...extra};
        if (extra.ground) { use(progs.things, {...u, mode: 1, spot: [(x - w * .08) / 1500, (y + h * .42) / 2000, w * 1.16 / 1500, h * .80 / 2000]}); gl.drawArrays(gl.TRIANGLES, 0, 6); }
        use(progs.things, {...u, spot: [x / 1500, y / 2000, w / 1500, h / 2000]}); gl.drawArrays(gl.TRIANGLES, 0, 6);
      };
      thing([0, 8, 450, 455], world.chair[0], world.chair[1], 450, 455, .20, [.2665, 0, .6885, .688], {band: 1});
      const behind = world.mug[0] < 1040 ? 1 : 0;
      thing([500, 260, 97, 96], world.mug[0], world.mug[1], 97, 96, .28, open, {flip: behind});
      for (const k of [world.a, world.b].sort((p, q) => p[1] - q[1])) thing([500, 8, 432, 195], k[0], k[1], 432 * k[2], 195 * k[2] * .8, .34, open, {flip: k[3], ground: 1});
    }
  }
  // Falling past one room after another.
  if (s > 6.538 && s < 6.70) {
    const k = (s - 6.538) / .162 * 4.2 + time * .04;
    v.photo = BARE; v.chan = [0, 1]; const keep = v.expo;
    for (let i = 6; i >= 0; i--) {
      const z = i + 1 - (k % 1), size = 1.15 / (z * z * .55 + .02);
      const o = {...v}; aimAt(o, [size * (tall ? .9 : .62 / wide * 1.2), size * (tall ? .5 : .62), .10 * sin((i + floor(k)) * 2.1) / z, .10 * cos((i + floor(k)) * 1.7) / z], .49, .60, 1.02);
      o.photo = (i + floor(k)) % 3 ? WHOLE : BED; o.chan = o.photo === BED ? [1, 0] : [0, 1]; o.sharp = max(0, o.sharp);
      o.show = clamp((z - .28) * 2.6) * clamp((7 - z) / 2); o.expo = keep * mix(.95, .30, clamp(z / 6)); o.blur = 0; o.frame[0] = min(o.frame[0], 40);
      if (o.frame[0] > .999) o.frame[0] += .0001;
      use(progs.plate, o); cover();
    }
  }
  if (s > 11.03 && s < 11.345) { use(progs.land, {...v, which: floor((s - 11.03) / AGE), age: s * 9 + time * .12}); cover(); }
  if (v.rockShow > .002) { use(progs.rock, {...v, show: v.rockShow}); cover(); }

  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  if (city) {
    gl.disable(gl.BLEND);
    use(progs.city, {...v, show: 1, eye: [0, -3.1 + .9 * step(11.36, 11.55, s), (s - 11.35) * 46 + time * .8], look: [-looks[0] * .10, looks[1] * .06 + .02], fog: v.top.map((q, i) => mix(q, v.low[i], .5))});
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, 2304);
    gl.enable(gl.BLEND);
    if (v.warm > .002) {
      // Not a system. A warmth, from ahead.
      gl.disable(gl.DEPTH_TEST);
      const k = v.warm; use(progs.field, {...v, top: [.99, .80, .64], low: [.97, .68, .50], glow: [.30, .28, .24], lamp: [0, tall ? -.2 : -.05, .5 + .7 * k, .5], cold: 0});
      gl.blendColor(0, 0, 0, k * .93); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); cover(); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
  }
  if (count) {
    gl.depthMask(form === PEOPLE);
    gl.bindVertexArray(arrays.grains); use(progs.grains, v);
    gl.drawArrays(gl.POINTS, 0, count);
    gl.depthMask(true);
  }
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
  if (city) {
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, view.world.fine); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, view.world.fb);
    gl.blitFramebuffer(0, 0, view.w, view.h, 0, 0, view.w, view.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  }
  gl.bindVertexArray(arrays.quad);
  if (v.bloom > .002 || v.veil > .002) for (let i = 0; i < 4; i++) {
    const src = i ? (i % 2 ? view.s1 : view.s2) : view.world, to = i % 2 ? view.s2 : view.s1, r = i < 2 ? 1 : 2.4;
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.fb); gl.viewport(0, 0, to.w, to.h);
    gl.activeTexture(gl.TEXTURE0 + SCRATCH); gl.bindTexture(gl.TEXTURE_2D, src.tex);
    use(progs.soften, {from: SCRATCH, stepBy: i % 2 ? [0, r / to.h] : [r / to.w, 0]});
    cover();
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, view.w, view.h);
  gl.activeTexture(gl.TEXTURE0 + SCRATCH); gl.bindTexture(gl.TEXTURE_2D, null);
  gl.activeTexture(gl.TEXTURE0 + WORLD); gl.bindTexture(gl.TEXTURE_2D, view.world.tex);
  gl.activeTexture(gl.TEXTURE0 + SPILL); gl.bindTexture(gl.TEXTURE_2D, view.s2.tex);
  use(progs.eye, v); cover();
  gl.bindTexture(gl.TEXTURE_2D, null);
  gl.activeTexture(gl.TEXTURE0 + WORLD); gl.bindTexture(gl.TEXTURE_2D, null);
}

/* The rest of the pictures, and the heavier forms, after the room has appeared. */
const pause = () => new Promise(r => setTimeout(r, 20));
const load = src => { const i = new Image(); i.src = src; return i.decode().then(() => i); };
async function prepare() {
  const put = (slot, data, size, type) => { gl.bindVertexArray(arrays.grains); buffer(slot, data, size, type); gl.bindVertexArray(null); };
  const [bare, depth, things] = await Promise.all(['./room-window.jpg?v=03be5c23da79', './depth.webp?v=645d4bdd5795', './things.webp?v=6bc043932c16'].map(load));
  picture(DEPTH, depth); picture(THINGS, things, true); await pause();
  picture(BARE, bare, true); await pause();
  // The room as it really was, with everything where it belongs.
  const c = document.createElement('canvas'), k = small ? .6 : 1; c.width = 1500 * k; c.height = 2000 * k;
  const g = c.getContext('2d'); g.scale(k, k); g.drawImage(bare, 0, 0);
  g.save(); g.beginPath(); g.rect(398, 0, 635, 1143); g.rect(398, 1179, 635, 197); g.clip(); g.drawImage(things, 0, 8, 450, 455, base.chair[0], base.chair[1], 450, 455); g.restore();
  g.drawImage(things, 500, 260, 97, 96, ...base.mug, 97, 96);
  for (const [x, y, z, flip] of [base.a, base.b]) {
    const w = 432 * z, h = 195 * z * .8;
    g.save(); g.translate(x + w / 2, y + h * .82); g.scale(1, .3); const r = g.createRadialGradient(0, 0, 10, 0, 0, w * .58);
    r.addColorStop(0, 'rgba(0,0,0,.6)'); r.addColorStop(.6, 'rgba(0,0,0,.36)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(-w, -w, w * 2, w * 2); g.restore();
    g.save(); g.translate(x + w / 2, y); g.scale(flip ? -1 : 1, 1); g.drawImage(things, 500, 8, 432, 195, -w / 2, 0, w, h); g.restore();
  }
  picture(WHOLE, c, true); await pause();
  put(1, forms.room(N, futon, depth), 4); await pause();
  for (const [i, pose] of [[2, 'sit'], [4, 'stand'], [6, 'hold']]) {
    const {place: at, normal} = forms.body(pose, N); put(i, at, 4); put(i + 1, normal, 4, gl.BYTE); await pause();
  }
  try { await document.fonts.load("40px 'Experience Mincho'", 'クンナー世界word'); } catch { /* another serif will do */ }
  put(8, forms.word(counts[WORD]), 4); await pause();
  put(9, forms.language(N), 4);
  ready = true; stillAt = -1;
}

/* ── 音 ───────────────────────────────────────── */
const button = $('sound'), room = $('ambience');
let sound;
function hum() {
  const ac = new (window.AudioContext || window.webkitAudioContext)(), all = ac.createGain();
  all.gain.value = 0;
  // Nothing in here may ever be sudden enough to hurt.
  const guard = ac.createDynamicsCompressor(); guard.threshold.value = -16; guard.ratio.value = 12; guard.attack.value = .004;
  all.connect(guard); guard.connect(ac.destination);
  const gain = (v = 0, to = all) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
  const filter = (type, f, q, to) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
  const tone = (f, to, level, type = 'sine') => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.connect(gain(level, to)); o.start(); return o; };
  const n = ac.sampleRate * 3, noise = ac.createBuffer(1, n, ac.sampleRate), d = noise.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const hiss = to => { const b = ac.createBufferSource(); b.buffer = noise; b.loop = true; b.connect(to); b.start(); };
  const chord = (list, to, type) => { for (const [f, l] of list) tone(f, to, l, type); };
  const wall = gain(), cut = filter('lowpass', 1400, .4, wall);
  ac.createMediaElementSource(room).connect(cut);
  const S = {ac, all, wall, cut};
  // The music he was given to lie down with.
  S.pad = gain(); S.padAt = filter('lowpass', 1600, .5, S.pad); S.notes = [146.8, 220, 277.2, 329.6, 440].map(f => { const g = gain(0, S.padAt); tone(f, g, .7, 'triangle'); tone(f * 1.003, g, .5); return g; });
  for (const k of ['low', 'press', 'warm', 'heart', 'city', 'high', 'shout', 'far', 'down']) S[k] = gain();
  chord([[54.8, .5], [55.3, .5], [82.3, .22]], S.low);
  // The same dark, higher up, where a phone can still say it.
  chord([[219.2, .10], [220.1, .10], [329.1, .07], [438.6, .05], [659, .025]], S.low);
  chord([[92.5, .3], [98.4, .3], [139.1, .2], [196.2, .1], [207.9, .1]], S.press, 'triangle');
  chord([[98, .32], [146.8, .24], [196, .16], [246.9, .12], [293.7, .07]], S.warm);
  chord([[440, .4], [660, .3], [880, .2], [1320, .08]], S.city);
  tone(46, S.heart, 1); S.fallTone = tone(140, S.down, .5, 'triangle');
  S.ring = tone(5200, S.high, .5); S.ring2 = tone(5207, S.high, .5);
  // A voice, but no words in it.
  const throat = gain(1, S.shout), mouth = [[720, 5, 1], [1180, 7, .7], [2700, 6, .3]].map(([f, q, l]) => filter('bandpass', f, q, gain(l, throat)));
  S.cords = [0, 1, 2].map(i => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 180 + i * 2; for (const m of mouth) o.connect(m); o.start(); return o; });
  const breathy = gain(.5); breathy.disconnect(); for (const m of mouth) breathy.connect(m); hiss(breathy);
  S.air = gain(); S.airAt = filter('bandpass', 900, .8, S.air); hiss(S.airAt);
  const street = filter('lowpass', 1300, .6, S.far); S.siren = ac.createOscillator(); S.siren.type = 'triangle'; S.siren.connect(street); S.siren.start();
  return S;
}
// Sound is on unless the reader has turned it off. A browser keeps a page silent
// until it is touched, so it is tried at once, and again at every first touch.
const memory = {get: () => { try { return localStorage.getItem('experience-sound'); } catch { return null; } },
  set: v => { try { localStorage.setItem('experience-sound', v); } catch { /* private browsing */ } }};
let wanted = memory.get() !== 'off', playing = false, since = 0, trying = false;
function show() {
  button.setAttribute('aria-pressed', playing);
  button.textContent = playing ? '音を止める' : '音を聴く';
}
async function sing(touched) {
  if (playing || trying || !wanted || document.hidden) return;
  trying = true;
  try {
    // Inside a touch both have to be asked for before anything is waited on.
    if (touched) { sound ||= hum(); sound.ac.resume(); }
    await room.play();
    sound ||= hum();
    await Promise.race([sound.ac.resume(), new Promise(r => setTimeout(r, 600))]);
    if (sound.ac.state !== 'running') throw 0;
    if (wanted && !document.hidden) { playing = true; since = performance.now(); stillAt = -1; }
    else hush();
  } catch { room.pause(); }
  trying = false;
  show();
}
function hush() {
  playing = false;
  if (sound) {
    sound.all.gain.cancelScheduledValues(sound.ac.currentTime);
    sound.all.gain.setTargetAtTime(0, sound.ac.currentTime, .12);
    setTimeout(() => { if (!playing) { room.pause(); sound.ac.suspend(); } }, 700);
  }
  show();
}
button.addEventListener('click', () => {
  wanted = !playing; memory.set(wanted ? 'on' : 'off');
  if (wanted) sing(true); else hush();
});
for (const kind of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(kind, e => {
  if (!playing && !button.contains(e.target)) sing(navigator.userActivation?.isActive ?? true);
}, {passive: true});
document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); else sing(false); });
function listen(s, time) {
  if (!sound || !playing) return;
  const S = sound, now = S.ac.currentTime, to = (g, v, t = .16) => g.setTargetAtTime(v, now, t), at = (...k) => along(s, k);
  const beat = (time * .92) % 1, thump = exp(-beat * 16) + (beat > .28 ? .6 * exp(-(beat - .28) * 18) : 0);
  const shut = max(along(s, track.lids), blink(s, 6.70, BLINK, 6.70 + BLINK * 6), blink(s, 11.03, AGE, 11.03 + AGE * 5.6));
  to(S.all.gain, .85, performance.now() - since < 2500 ? .7 : .12);
  to(S.wall.gain, (1 - .8 * shut) * at(1.3, 1, 1.8, .35, 2.4, .2, 2.5, 0, 4.26, 0, 4.36, .9, 4.95, .8, 4.99, 0, 5.43, 0, 5.94, .6, 5.99, .1, 6.05, .7, 6.96, .6, 7, 0, 14, 0, 14.3, .7, 15.6, .8, 15.95, .5, 16, .7));
  to(S.cut.frequency, at(1.3, 5000, 1.8, 700, 4.26, 2600, 4.5, 6000, 4.95, 1800, 5.43, 300, 5.94, 5000, 14, 600, 14.4, 5000, 15.5, 5000, 15.8, 900));
  to(S.pad.gain, at(.6, .075, 1.6, .085, 2.44, .085, 2.52, .012, 2.535, 0), .06);
  to(S.padAt.frequency, at(1.6, 1500, 2.44, 1500, 2.52, 160));
  S.notes.forEach((g, i) => to(g.gain, .10 + max(0, sin(time * .21 + i * 1.9)) ** 2 * .55, .5));
  to(S.down.gain, at(2.655, 0, 2.70, .05, 2.79, .16, 2.86, 0), .04); to(S.fallTone.frequency, at(2.66, 170, 2.78, 90, 2.86, 26), .05);
  // The word itself comes in complete silence.
  to(S.low.gain, at(3.42, 0, 3.7, .12, 3.94, .22, 3.99, 0, 4.04, .12, 4.24, .10, 4.26, 0, 4.99, 0, 5.05, .14, 5.42, .03, 5.5, 0, 6.53, 0, 6.56, .28, 6.69, .1, 6.71, 0, 9, 0, 9.06, .16, 9.5, .10, 9.6, 0, 9.66, 0, 9.72, .34, 9.92, .08, 10, 0, 11.98, 0, 12.1, .12, 12.48, .20, 12.52, 0));
  to(S.heart.gain, thump * at(4.99, 0, 5.12, .5, 5.38, .5, 5.44, 0, 15.3, 0, 15.42, .22, 15.6, 0), .012);
  to(S.warm.gain, at(5.44, 0, 5.6, .05, 5.9, .09, 5.98, 0, 9.44, 0, 9.6, .10, 9.66, 0, 9.82, 0, 9.98, .11, 10.6, .24, 10.74, .10, 11.02, 0, 11.76, 0, 11.93, .22, 11.99, 0, 12.53, 0, 12.8, .11, 13.2, .10, 13.6, .15, 13.96, .03, 14.62, 0, 14.85, .06, 15.4, .09, 15.62, 0, 16, .03), .3);
  to(S.press.gain, at(12.1, 0, 12.35, .04, 12.49, .09, 12.515, 0), .05);
  to(S.city.gain, at(11.34, 0, 11.38, .022, 11.74, .026, 11.88, 0));
  // 叫び。 It rises past the voice, past hearing, and then there is only the ringing.
  to(S.shout.gain, at(7.65, 0, 7.70, .15, 7.88, .28, 7.955, 0), .05);
  S.cords.forEach((o, i) => to(o.frequency, at(7.65, 190, 7.76, 330, 7.90, 560, 7.95, 1500) * (1 + i * .012 + .02 * sin(time * (31 + i * 5))), .03));
  to(S.high.gain, at(7.88, 0, 7.95, .030, 8.08, .010, 8.6, .008, 8.95, 0), .1); to(S.ring.frequency, at(7.88, 1800, 7.96, 5200, 8.9, 6300), .08); to(S.ring2.frequency, at(7.88, 1806, 7.96, 5207, 8.9, 6309), .08);
  to(S.air.gain, at(7.02, 0, 7.12, .05, 7.6, .07, 7.65, 0, 9.16, 0, 9.3, .09, 9.46, .07, 9.62, 0, 9.66, 0, 9.72, .10, 9.92, 0) * (s < 7.7 ? .3 + .7 * abs(sin(time * 5.3) * sin(time * 3.1 + 1)) : 1) + (s > 6.54 && s < 6.70 ? .06 : 0)
    // Leaves, outside the window.
    + (1 - shut) * (1 + .6 * sin(time * .37)) * at(4.26, 0, 4.4, .034, 4.9, .030, 4.99, 0, 5.6, 0, 5.94, .03, 6.5, .03, 6.53, 0, 6.70, 0, 6.72, .03, 6.96, .02, 6.99, 0, 14.1, 0, 14.5, .026, 14.9, .02, 15.2, .012, 15.95, .012, 16, .018), .06);
  to(S.airAt.frequency, s < 6.53 ? 2300 : s < 6.70 ? 420 : s < 6.99 ? 2300 : s < 8 ? 1700 : s < 9.65 ? 2600 : s < 11 ? 150 : 2300);
  to(S.far.gain, at(14.02, 0, 14.12, .022, 14.34, .055, 14.55, .030, 14.72, 0), .25);
  to(S.siren.frequency, ((performance.now() / 1300) % 1 < .5 ? 960 : 770) * at(14.1, 1.03, 14.36, 1.0, 14.6, .95), .012);
}

/* ── 時間 ─────────────────────────────────────── */
const calm = matchMedia('(prefers-reduced-motion: reduce)'), stop = $('motion');
let still = calm.matches, stillAt = -1, s = 0, clock = 6, flow = 0, breathing = 0, before = 0, slow = 0, frames = 0, shown = false, lost = false;
const aim = [0, 0];
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { aim[0] = e.clientX / vw * 2 - 1; aim[1] = 1 - e.clientY / vh * 2; } }, {passive: true});
function setStill(v) {
  still = v; stillAt = -1; s = place();
  page.classList.toggle('calm', v);
  stop.setAttribute('aria-pressed', v); stop.textContent = v ? '動きを再開' : '動きを止める';
}
stop.addEventListener('click', () => setStill(!still));
calm.addEventListener('change', () => setStill(calm.matches));

function frame(now) {
  if (lost) return;
  requestAnimationFrame(frame);
  if (document.hidden) { before = now; return; }
  const dt = min(.05, max(.001, (now - before) / 1000)), took = now - before;
  before = now;
  const there = place();
  if (still) {
    // Without motion the story is a set of pictures, one for each thing said.
    const near = stills.reduce((a, b) => abs(b - there) < abs(a - there) ? b : a);
    const at = near === last ? near + scrollY : near;
    if (at === stillAt) return;
    stillAt = at; s = near; looks[0] = looks[1] = 0;
    speak(near); draw(near, 21, 10, .5); listen(near, 21);
  } else {
    s += (there - s) * (1 - exp(-dt * (abs(there - s) > 1.5 ? 9 : 5.2)));
    if (abs(there - s) < .0002) s = there;
    const pace = along(s, track.pace);
    clock += dt * pace; flow += dt * pace * .5; breathing += dt * .95;
    for (let i = 0; i < 2; i++) looks[i] += ((abs(aim[i]) + abs(aim[1 - i]) ? aim[i] : .5 * sin(now / 5200 + i * 2)) - looks[i]) * (1 - exp(-dt * 2.4));
    speak(s); draw(s, clock, flow, sin(breathing), now / 1000); listen(s, clock);
    // If the machine is out of breath, draw a little coarser.
    if (took < 200 && ++frames > 20) { slow += (took - slow) * .06; if (frames > 70 && slow > 27 && scale > .5) { scale *= .82; frames = 0; slow = 16; resize(); } }
  }
  if (!shown) { shown = true; page.classList.add('rendered'); speak(s); prepare(); }
}

async function start() {
  measure();
  try { await futon.decode(); } catch { /* the photograph may already be there */ }
  if (!futon.naturalWidth || !setup()) { page.classList.remove('film'); return; }
  resize(); setStill(still); stop.hidden = false;
  addEventListener('resize', () => { resize(); stillAt = -1; });
  new ResizeObserver(() => { measure(); stillAt = -1; }).observe(story);
  canvas.addEventListener('webglcontextlost', () => { lost = true; page.classList.remove('film', 'rendered'); });
  requestAnimationFrame(now => { before = now; frame(now); });
  sing(false);
}
start();
