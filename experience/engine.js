// 意識だけになった日。 The page is one long shot. Where the reader has scrolled
// to is the only clock of the story: `s` is the chapter plus how far into it.
import * as shaders from './shaders.js?v=0062d700f17d';
import * as forms from './forms.js?v=ce91456bfa94';

const {min, max, abs, sin, cos, PI, sqrt, exp, floor, round, hypot} = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
const page = document.documentElement, $ = id => document.getElementById(id);
const canvas = $('space'), photo = $('room-photo'), story = $('story');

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
const NONE = 0, NEAR = 1, TORUS = 2, FALL = 3, BREATH = 4, SELF = 5, DUST = 6, ROOM = 7, HAND = 8, PAIR = 9;
// [form, from, until it has fully arrived]
const cast = [[NONE, 0, 0], [TORUS, 2.74, 3.06], [BREATH, 3.93, 4.12], [DUST, 4.80, 4.98], [NEAR, 5.0, 5.14],
  [FALL, 5.90, 6.06], [SELF, 6.93, 7.10], [DUST, 7.93, 8.0], [ROOM, 8.90, 8.94], [NONE, 10.04, 10.12],
  [HAND, 10.99, 11.16], [PAIR, 11.86, 12.14]];
const white = [.905, .922, .95], paper = [.937, .922, .895];
const track = {
  photoMix: [1.93, 1, 1.985, 0, 9.78, 0, 10.0, 1, 11.80, 1, 12.0, 0],
  haze: [.12, 1, .82, 0],
  warp: [.72, 0, 1.12, .32, 1.62, 1, 1.95, 1.5, 2.1, 0],
  vivid: [.60, 0, 1.5, .82, 2, 1, 2.1, 0],
  blur: [1.78, 0, 1.95, 2.4, 2.2, 0, 10.96, 0, 11, 4.6],
  dim: [1.7, 1, 1.95, .8, 2.2, 1, 10.96, 1, 11, .20, 11.55, .30],
  drain: [9.9, 0, 10.2, .34, 10.9, .5, 11, .25, 11.5, 0],
  screen: [10.08, 1, 10.40, .60, 10.97, .56, 11.0, 1],
  forms: [1.97, 0, 2.14, .62, 2.5, .95, 2.80, .55, 2.98, 0],
  lids: [1.66, 0, 1.75, .46, 1.81, .10, 1.95, 1, 2.0, 1, 2.05, 0, 8.86, 0, 8.905, 1, 8.94, 1, 9.02, .62, 9.06, .82, 9.20, 0, 10.93, 0, 10.985, 1, 11.0, 1, 11.07, 0],
  bloom: [0, 0, 1.9, 0, 2.1, .5, 2.8, .4, 3, 0, 4, 0, 4.2, .6, 5.8, .6, 5.95, .2, 6.8, .3, 7.1, .6, 8.0, .6, 8.1, .28, 8.8, .28, 8.92, 0, 11, 0, 11.15, .16, 11.8, .1, 12, 0],
  veil: [2.0, .5, 2.3, .22, 2.66, .3, 2.88, .8, 3.1, 0, 3.84, 0, 3.97, .75, 4.14, 0, 8.98, .85, 9.26, 0, 11.82, 0, 11.98, .7, 12.18, 0],
  tunnel: [5.9, 0, 6.3, .22, 6.75, .62, 7.0, .2, 7.2, 0, 11.0, 0, 11.1, .28, 11.8, .1, 12, 0],
  split: [.7, .05, 1.8, 1.0, 2.4, .6, 3.0, .12, 3.6, .2, 3.9, .7, 4.1, .4, 8.9, .3, 10, 0],
  blackout: [7.62, 0, 7.78, 1, 8.02, 1, 8.12, 0],
  strain: [3.1, .05, 3.55, .45, 3.9, 1, 4, 1],
  still: [4.60, 0, 4.86, 1],
  presenceTone: [5.30, 0, 5.46, 1, 5.62, .9, 5.72, .0],
  thread: [5.60, 0, 5.68, 1, 5.9, 1],
  snap: [5.74, 0, 5.90, 1],
  spread: [7.24, 0, 7.72, 1],
  show: [8.05, 0, 8.36, 1, 8.70, 1, 8.88, 0, 11.24, 0, 11.32, 1, 11.78, 1, 11.88, 0],
  colour: [9.70, 0, 9.98, 1],
  settle: [9.0, 1, 9.62, 1, 9.86, 0],
  gather: [8.94, 0, 9.22, 1],
  hold: [11.0, .15, 11.24, 1],
  warmth: [11.12, .12, 11.62, 1],
  fall: [5.88, 0, 6.2, .5, 7.0, 6.6],
  rush: [5.9, .2, 6.35, 1.4, 6.8, 3, 7, 1],
  // How fast time itself goes. Once it stops.
  pace: [3.3, 1, 3.9, 1.5, 4.15, 1, 4.56, .8, 4.72, 0, 4.84, 0, 4.95, .5, 5.2, 1, 7, .6, 9, 1],
  air: [3.95, 1.9, 4.2, 1.5, 4.42, .8, 4.6, .25, 4.68, 0],
  top: [2.62, [0, 0, .004], 2.96, white, 3.86, white, 4.1, [.050, .058, .088], 4.6, [.030, .035, .056], 4.86, [.060, .058, .072], 5.3, [.022, .026, .046], 6.2, [.010, .012, .024],
    6.8, [0, 0, 0], 8, [.004, .005, .012], 8.86, [.004, .005, .012], 8.92, [.93, .94, .96], 9.99, [.92, .93, .955], 10.04, [.018, .02, .026], 11, [.03, .026, .026], 11.8, [.10, .085, .078], 12, paper],
  low: [2.62, [0, 0, 0], 2.96, [.85, .873, .912], 3.86, [.76, .775, .82], 4.1, [.030, .033, .056], 4.6, [.016, .02, .036], 4.86, [.038, .036, .046], 5.3, [.010, .012, .026], 6.2, [.002, .003, .009],
    6.8, [0, 0, 0], 8.86, [0, 0, .003], 8.92, [.88, .895, .925], 9.99, [.86, .88, .91], 10.04, [.006, .007, .010], 11, [.014, .012, .012], 11.8, [.06, .05, .045], 12, [.918, .896, .862]],
  glow: [2.4, [0, 0, 0], 2.8, [.45, .47, .52], 3.0, [.03, .03, .03], 4, [0, 0, 0], 4.62, [0, 0, 0], 4.86, [.085, .070, .055], 5.1, [.02, .02, .03], 5.9, [0, 0, 0], 7.0, [0, 0, 0], 7.25, [.040, .020, .008], 7.72, [.055, .028, .012], 8, [0, 0, 0],
    11.8, [0, 0, 0], 12, [.03, .025, .01]],
  disc: [5.88, [2.8, .7, 0], 5.98, [2.0, .8, .9], 6.10, [.98, .8, .95], 6.45, [.50, .7, .92], 6.76, [.14, .4, .85], 6.94, [.03, .5, .5], 7.02, [.01, .5, 0]],
  presence: [5.0, [2.6, .9, 8.5], 5.24, [.10, .16, 3.3], 5.58, [-.02, .10, 2.7], 5.74, [-1.3, .75, 4.6], 5.92, [-2.8, 1.8, 10.5]],
  torusEye: [2.7, [0, .5, -11], 3.08, [0, .30, -5.2], 3.32, [-.3, .2, -4.3], 3.47, [-2.2, -.1, -1.5], 3.60, [-.2, .2, -4.6], 3.73, [1.9, .15, -1.3], 3.88, [0, .1, -3.4], 4, [0, .1, -1.6]],
  torusLook: [2.7, [0, .03], 3.32, [.05, .02], 3.47, [-.12, -.03], 3.60, [.05, 0], 3.73, [.16, .03], 3.88, [0, 0]],
  roomEye: [8.94, [0, 0, -.35], 9.2, [.10, .06, .0], 9.45, [-.30, .08, .46], 9.66, [.24, .03, .34], 9.84, [0, 0, 0]],
  roomLook: [8.94, [0, 0], 9.45, [-.13, .015], 9.66, [.07, 0], 9.84, [0, 0]],
  memory: [11.30, -.2, 11.65, 6.7]
};

/* ── 言葉 ─────────────────────────────────────── */
const chapters = [...document.querySelectorAll('.chapter')].map(el => ({
  el, top: 0, height: 1,
  words: [...el.querySelectorAll('.say')].map(w => ({el: w, at: w.dataset.at.split(' ').map(Number), on: -1}))
}));
const stills = [0, 2.35, 7.35, ...chapters.flatMap((c, i) => c.words.map(w => i + (w.at[0] + w.at[1]) / 2)), chapters.length - 1].sort((a, b) => a - b);
const last = chapters.length - 1;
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
      const [a, b] = w.at, on = j === i ? min(ease(clamp((f - a) / .055)), ease(clamp((b - f) / .055))) : 0;
      if (abs(on - w.on) < .002) continue;
      w.on = on;
      w.el.style.setProperty('--on', on.toFixed(3));
    }
  });
  page.style.setProperty('--p', (s / last).toFixed(4));
  page.classList.toggle('light', s < 1.6 || (s > 2.88 && s < 3.95) || (s > 9.02 && s < 9.9) || s > 11.93);
  page.classList.toggle('gone', s > 7.6 && s < 8.12);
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
      prog.sets[name] = {
        [gl.FLOAT]: v => gl.uniform1f(at, v), [gl.FLOAT_VEC2]: v => gl.uniform2fv(at, v),
        [gl.FLOAT_VEC3]: v => gl.uniform3fv(at, v), [gl.FLOAT_VEC4]: v => gl.uniform4fv(at, v),
        [gl.INT_VEC2]: v => gl.uniform2iv(at, v), [gl.SAMPLER_2D]: v => gl.uniform1i(at, v)
      }[type];
    }
  }
  for (const k in prog.sets) if (values[k] !== undefined) prog.sets[k](values[k]);
}
function buffer(slot, data, size, type, stepped) {
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(slot);
  gl.vertexAttribPointer(slot, size, type || gl.FLOAT, !!type, 0, 0);
  if (stepped) gl.vertexAttribDivisor(slot, 1);
}
function picture(unit, source, mip) {
  const t = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  return t;
}

const small = min(screen.width, screen.height) < 600;
const N = small ? 42000 : 96000, PAIRS = small ? 36000 : 80000;
const counts = {[NONE]: 0, [NEAR]: small ? 9000 : 17000, [TORUS]: N, [FALL]: small ? 14000 : 28000, [BREATH]: small ? 6500 : 20000,
  [SELF]: 3000, [DUST]: 9000, [ROOM]: N, [HAND]: small ? 42000 : 80000, [PAIR]: PAIRS};
const progs = {}, arrays = {}, seat = {};
let deep, samples = 0, scale = 1, wide = 1;

function setup() {
  gl = canvas.getContext('webgl2', {alpha: false, antialias: false, powerPreference: 'high-performance'});
  if (!gl) return false;
  deep = !!gl.getExtension('EXT_color_buffer_float');
  const S = shaders;
  progs.space = program(S.quad, S.space); progs.grains = program(S.grains, S.grainInk);
  progs.panes = program(S.panes, S.paneInk); progs.ring = program(S.ring, S.ringInk);
  progs.soften = program(S.quad, S.soften); progs.eye = program(S.quad, S.eye);
  arrays.quad = gl.createVertexArray();
  arrays.grains = gl.createVertexArray(); gl.bindVertexArray(arrays.grains);
  buffer(0, forms.seeds(N), 4);
  for (let i = 1; i < 5; i++) gl.vertexAttrib4f(i, 0, 0, 0, 0);

  arrays.wall = gl.createVertexArray(); gl.bindVertexArray(arrays.wall);
  const wall = [];
  for (let d = 10; d >= 0; d--) for (let y = -3; y <= 3; y++) for (let x = -4; x <= 4; x++) wall.push(x, y, d, forms.random());
  buffer(0, new Float32Array(wall), 4, 0, true);
  gl.bindBuffer(gl.ARRAY_BUFFER, seat.wall = gl.getParameter(gl.ARRAY_BUFFER_BINDING));
  arrays.past = gl.createVertexArray(); gl.bindVertexArray(arrays.past);
  // Older loves first, and at last the light in the window of his own house.
  buffer(0, new Float32Array([0, 3, 0, .1, 1, 0, 0, .3, 2, 13, 0, .2, 3, 10, 0, .4, 4, 6, 0, .1, 5, 8, 0, .3, 6, 7, 0, .1]), 4, 0, true);

  arrays.ring = gl.createVertexArray(); gl.bindVertexArray(arrays.ring);
  const U = 120, V = 20, at = [], order = [];
  for (let i = 0; i <= U; i++) for (let j = 0; j <= V; j++) at.push(i / U, j / V);
  for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) { const a = i * (V + 1) + j, b = a + V + 1; order.push(a, b, a + 1, a + 1, b, b + 1); }
  buffer(0, new Float32Array(at), 2);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(order), gl.STATIC_DRAW);
  arrays.ringCount = order.length;
  gl.bindVertexArray(null);
  picture(0, photo, true);
  picture(1, new ImageData(1, 1));
  samples = min(small ? 2 : 4, gl.getParameter(gl.MAX_SAMPLES));
  for (const k in progs) if (!gl.getProgramParameter(progs[k].p, gl.LINK_STATUS)) {
    const p = progs[k].p;
    console.error(k, gl.getProgramInfoLog(p), ...gl.getAttachedShaders(p).map(sh => gl.getShaderInfoLog(sh)));
    return false;
  }
  return true;
}

function target(w, h, depth) {
  const f = {w, h, fb: gl.createFramebuffer(), tex: gl.createTexture()};
  gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, f.tex);
  if (deep) gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h); else gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, f.fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, f.tex, 0);
  if (depth) {
    f.depth = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, f.depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, f.depth);
  }
  return f;
}
function refine(f) {
  // The ring is the one thing with a hard edge, so it gets a finer sheet.
  f.fine = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f.fine);
  f.a = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, f.a);
  gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, deep ? gl.RGBA16F : gl.RGBA8, f.w, f.h);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, f.a);
  f.b = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, f.b);
  gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, f.w, f.h);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, f.b);
}
function discard(f) {
  if (!f) return;
  gl.deleteTexture(f.tex); gl.deleteFramebuffer(f.fb);
  if (f.fine) gl.deleteFramebuffer(f.fine);
  for (const r of [f.depth, f.a, f.b]) if (r) gl.deleteRenderbuffer(r);
}
function resize() {
  measure();
  if (!gl) return;
  const dpr = min(devicePixelRatio || 1, small ? 2 : 1.75) * scale;
  const w = max(2, round(vw * dpr)), h = max(2, round(vh * dpr));
  if (view.w === w && view.h === h) return;
  canvas.width = w; canvas.height = h;
  for (const f of [view.world, view.s1, view.s2]) discard(f);
  view = {w, h, world: target(w, h, true), s1: target(max(2, w >> 2), max(2, h >> 2)), s2: target(max(2, w >> 2), max(2, h >> 2))};
  wide = w / h;
  view.aspect = wide > 1 ? [wide, 1] : [1, 1 / wide];
  view.lens = [1 / view.aspect[0], 1 / view.aspect[1]];
  // The room fills the frame. On a tall screen it stands on the floor of it.
  const A = 16 / 9;
  if (wide >= A) view.fit = [1, wide / A, 0, 0];
  else {
    const tall = clamp((1.1 - wide) / .5), k = mix(1, .66, tall), fx = A * k / wide;
    view.fit = [fx, k, clamp(-(.54 * 2 - 1) * fx, 1 - fx, fx - 1), -(1 - k)];
  }
}

/* ── 一枚の絵 ───────────────────────────────────── */
const looks = [0, 0];
function draw(s, time, flow, breath) {
  const v = {time, flow, breath, bend: (s - 2.7) * 2.4 + time * .07};
  for (const k in track) v[k] = along(s, track[k]);
  // In the closing, on a tall screen, the two of them scroll away with the page.
  const tall = wide < .85, climb = max(0, scrollY - chapters[last].top) / vh;
  let f = 0;
  while (f < cast.length - 1 && s >= cast[f + 1][1]) f++;
  const [form, from, until] = cast[f], t = f ? clamp((s - from) / max(.001, until - from)) : 1;
  const was = f ? cast[f - 1][0] : NONE, moving = t < 1;
  const most = k => ready || ![ROOM, HAND, PAIR].includes(k) ? counts[k] : 0;
  v.form = moving ? [was, form] : [form, NONE];
  v.turn = moving ? max(.0001, t) : 0;
  v.most = [most(v.form[0]), most(v.form[1])];
  const count = max(v.most[0], v.most[1]);
  Object.assign(v, {fit: view.fit, aspect: view.aspect, lens: view.lens, res: [view.w, view.h], photo: 0, atlas: 1, world: 2, spill: 3});
  v.density = sqrt((small ? 70000 : 96000) / N) * (tall ? .92 : 1);
  if (tall) v.screen = 1 - (1 - v.screen) * .42;
  v.arrive = form === FALL || was === FALL ? v.rush : v.gather;
  v.travel = (s - 8) * 9 + time * .16;
  v.drop = tall ? .15 : 0; v.zoom = tall ? 1.7 : 1.02;
  v.warm = s > 10 ? 0 : .5;
  v.phase = (s - 2) * 1.5 + time * .035;
  v.gaze = looks;
  if (form === ROOM || (moving && was === ROOM)) {
    const free = v.settle;
    v.eye = v.roomEye.map((q, i) => q + (i < 2 ? looks[i] * .12 * free : 0)); v.look = [v.roomLook[0] - looks[0] * .05 * free, v.roomLook[1] + looks[1] * .03 * free];
  } else { v.eye = v.torusEye; v.look = [v.torusLook[0] - looks[0] * .10, v.torusLook[1] + looks[1] * .07]; }
  v.handAt = tall ? [-.12, -.40 + .02 * sin(time * .6), 3.05] : [mix(-1.35, -1.0, clamp((1.8 - wide) / .6)), -.10 + .02 * sin(time * .6), 3.55];
  const lift = along(s, [11, .5, 11.3, 0]);
  v.handAt[1] -= lift * 1.1;
  v.handTurn = [.16 * sin(time * .31) + looks[0] * .16 + mix(.5, -.10, clamp((s - 11) / .5)), -.12 + .06 * sin(time * .43) - looks[1] * .10 - lift * .5];
  v.pairSize = tall ? 1.02 : 1.42; v.pairAt = tall ? [-.04, along(s, [12.84, -1.62, 13, -.12]) + climb * 2 * view.aspect[1]] : [-view.aspect[0] * .40, -.74];
  v.memory = [v.memory, tall ? -.95 : 1.15, tall ? 2.35 : .18, 0];

  gl.bindFramebuffer(gl.FRAMEBUFFER, view.world.fb);
  const ringOn = s > 10.995 && s < 11.93 && ready;
  if (ringOn) { if (!view.world.fine) refine(view.world); gl.bindFramebuffer(gl.FRAMEBUFFER, view.world.fine); }
  gl.viewport(0, 0, view.w, view.h);
  gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
  if (v.blackout < .999) {
    gl.bindVertexArray(arrays.quad); use(progs.space, v); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (v.show > .002) {
      if (s < 9) {
        gl.bindVertexArray(arrays.wall); gl.bindBuffer(gl.ARRAY_BUFFER, seat.wall);
        v.mode = 0; use(progs.panes, v);
        // Far ones first: the row that has just been passed becomes the farthest.
        const each = 63, passed = ((floor(v.travel / 3.1) % 11) + 11) % 11, first = 11 - passed;
        for (const [row, rows] of [[first, passed], [0, first]]) if (rows) {
          gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, row * each * 16);
          gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, rows * each);
        }
      } else { gl.bindVertexArray(arrays.past); v.mode = 1; use(progs.panes, v); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, 7); }
    }
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    if (ringOn) {
      const F = forms.finger, k = F.at, a = F.from, b = F.to;
      v.spotAt = [0, 1, 2].map(i => mix(a[i], b[i], k)); v.axis = [0, 1, 2].map(i => b[i] - a[i]);
      v.radius = mix(a[3], b[3], k) * .985;
      const on = clamp((s - 11.04) / .1) * (1 - clamp((s - 11.84) / .06));
      v.gleam = along(s, [11.6, 0, 11.78, 1]);
      v.show = on;
      gl.bindVertexArray(arrays.ring); use(progs.ring, v);
      if (on > .01) gl.drawElements(gl.TRIANGLES, arrays.ringCount, gl.UNSIGNED_SHORT, 0);
    }
    if (count) {
      const solid = k => [TORUS, ROOM, HAND, PAIR, NONE].includes(k);
      gl.depthMask(solid(v.form[0]) && solid(v.form[1]));
      gl.bindVertexArray(arrays.grains); use(progs.grains, v);
      gl.drawArrays(gl.POINTS, 0, count);
      gl.depthMask(true);
    }
  }
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
  if (ringOn) {
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, view.world.fine); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, view.world.fb);
    gl.blitFramebuffer(0, 0, view.w, view.h, 0, 0, view.w, view.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  }
  gl.bindVertexArray(arrays.quad);
  if (v.bloom > .002 || v.veil > .002) for (let i = 0; i < 4; i++) {
    const from = i ? (i % 2 ? view.s1 : view.s2) : view.world, to = i % 2 ? view.s2 : view.s1, r = (i < 2 ? 1 : 2.4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.fb); gl.viewport(0, 0, to.w, to.h);
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, from.tex);
    use(progs.soften, {from: 4, stepBy: i % 2 ? [0, r / to.h] : [r / to.w, 0]});
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, view.w, view.h);
  gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, null);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, view.world.tex);
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, view.s2.tex);
  use(progs.eye, v); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindTexture(gl.TEXTURE_2D, null);
}

/* The heavier forms are made one at a time, after the room has appeared. */
const pause = () => new Promise(r => setTimeout(r, 24));
async function prepare() {
  const put = (slot, data, type) => { gl.bindVertexArray(arrays.grains); buffer(slot, data, 4, type); gl.bindVertexArray(null); };
  await pause();
  const {place: where, hue} = forms.room(N, photo);
  put(1, where); put(2, hue, gl.UNSIGNED_BYTE); await pause();
  put(3, forms.hand(N)); await pause();
  const two = new Float32Array(N * 4); two.set(forms.pair(PAIRS));
  put(4, two); await pause();
  ready = true;
  if (still) stillAt = -1;
  const sheet = document.createElement('canvas'), {w, h, cols} = forms.cell;
  sheet.width = w * cols; sheet.height = h * cols;
  const g = sheet.getContext('2d');
  for (let i = 0; i < 16; i++) { forms.drawView(g, i, small ? 12000 : 22000); await pause(); }
  picture(1, sheet, true);
  if (still) stillAt = -1;
}

/* ── 音 ───────────────────────────────────────── */
const button = $('sound'), room = $('ambience');
let sound;
function hum() {
  const ac = new (window.AudioContext || window.webkitAudioContext)(), all = ac.createGain();
  all.gain.value = 0; all.connect(ac.destination);
  const gain = (v = 0, to = all) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
  const filter = (type, f, q, to) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
  const tone = (f, to, level, type = 'sine') => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.connect(gain(level, to)); o.start(); return o; };
  const n = ac.sampleRate * 3, noise = ac.createBuffer(1, n, ac.sampleRate), d = noise.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const hiss = to => { const b = ac.createBufferSource(); b.buffer = noise; b.loop = true; b.connect(to); b.start(); };
  const wall = gain(.9), cut = filter('lowpass', 1400, .4, wall);
  ac.createMediaElementSource(room).connect(cut);
  const low = gain(), press = gain(), sand = gain(), air = gain(), heart = gain(), warm = gain();
  for (const [f, l] of [[54.8, .5], [55.3, .5], [82.3, .22], [110.2, .10]]) tone(f, low, l);
  for (const [f, l] of [[92.5, .30], [98.4, .30], [196.2, .10], [207.9, .10]]) tone(f, press, l, 'triangle');
  const sandAt = filter('bandpass', 3200, .7, sand); hiss(sandAt);
  const airAt = filter('bandpass', 620, .9, air); hiss(airAt);
  for (const [f, l] of [[98, .32], [146.8, .24], [196, .16], [246.9, .12], [293.7, .07]]) tone(f, warm, l);
  const beat = tone(46, heart, 1);
  return {ac, all, wall, cut, low, press, sand, sandAt, air, airAt, heart, beat, warm};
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
  // Inside the editing page (./edit/) the film is only a proof, and stays silent.
  if (playing || trying || !wanted || document.hidden || parent !== window) return;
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
function listen(s, time, breath) {
  if (!sound || !playing) return;
  const now = sound.ac.currentTime, to = (g, v, t = .18) => g.setTargetAtTime(v, now, t), at = (...k) => along(s, k);
  const beat = (time * .92) % 1, thump = exp(-beat * 16) + .6 * exp(-max(0, beat - .28) * 18) * (beat > .28 ? 1 : 0);
  to(sound.all.gain, document.hidden ? 0 : .55 * (1 - along(s, track.blackout)) * at(4.62, 1, 4.74, .0, 4.86, 0, 5.02, 1), performance.now() - since < 4000 ? 1.4 : .12);
  to(sound.wall.gain, at(1.6, 1, 2.1, .45, 3, .3, 4, .2, 5.4, .12, 6, 0, 9.8, 0, 10.1, .30, 11.1, .4, 12, 1));
  to(sound.cut.frequency, at(1, 4200, 2, 900, 3, 500, 9.9, 260, 11, 700, 12, 5200));
  to(sound.low.gain, at(1.2, 0, 2.2, .20, 3.8, .28, 4.5, .12, 6, .22, 6.9, .30, 7.2, .14, 8.2, .16, 9.0, .05, 10, .07, 11.4, .04, 12, 0));
  to(sound.press.gain, at(2.9, 0, 3.4, .045, 3.92, .13, 4.4, .06, 4.62, 0));
  to(sound.sand.gain, at(2.7, 0, 3.1, .035, 3.9, .08, 4.1, 0, 5.95, 0, 6.6, .05, 7.0, 0, 9.0, 0, 9.3, .022, 9.9, 0) * (.7 + .3 * sin(time * .8)));
  to(sound.sandAt.frequency, at(3, 3600, 3.9, 1700, 6, 500, 6.8, 240, 9, 5200), .3);
  to(sound.air.gain, abs(cos(breathing)) * at(3.8, 0, 4.1, .30, 4.55, .16, 4.66, 0, 11.95, 0, 12.2, .13), .08);
  to(sound.airAt.frequency, cos(breathing) > 0 ? 860 : 520, .2);
  to(sound.heart.gain, thump * at(4.9, 0, 5.3, .55, 5.7, .5, 5.95, 0, 11.95, 0, 12.2, .22), .012);
  to(sound.warm.gain, at(7.0, 0, 7.35, .11, 7.7, .07, 11.4, 0, 12.1, .10, 13, .07), .5);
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
    stillAt = at; s = near; looks[0] = looks[1] = 0; breathing = .6;
    draw(near, 21, 0, .5); speak(near); listen(near, 21, .5);
  } else {
    s += (there - s) * (1 - exp(-dt * (abs(there - s) > 1.5 ? 9 : 5.2)));
    if (abs(there - s) < .0002) s = there;
    const pace = along(s, track.pace);
    clock += dt * pace; flow += dt * pace * .5;
    breathing += dt * (s < 5 ? along(s, track.air) : .95);
    for (let i = 0; i < 2; i++) looks[i] += ((abs(aim[i]) + abs(aim[1 - i]) ? aim[i] : .5 * sin(now / 5200 + i * 2)) - looks[i]) * (1 - exp(-dt * 2.4));
    draw(s, clock, flow, sin(breathing)); speak(s); listen(s, clock, sin(breathing));
    // If the machine is out of breath, draw a little coarser.
    if (took < 200 && ++frames > 20) { slow += (took - slow) * .06; if (frames > 70 && slow > 27 && scale > .5) { scale *= .82; frames = 0; slow = 16; resize(); } }
  }
  if (!shown) { shown = true; page.classList.add('rendered'); speak(s); prepare(); }
}

async function start() {
  measure();
  try { await photo.decode(); } catch { /* the photograph may already be there */ }
  if (!photo.naturalWidth || !setup()) { page.classList.remove('film'); return; }
  resize(); setStill(still); stop.hidden = false;
  addEventListener('resize', () => { resize(); stillAt = -1; });
  new ResizeObserver(() => { measure(); stillAt = -1; }).observe(story);
canvas.addEventListener('webglcontextlost', () => { lost = true; page.classList.remove('film', 'rendered'); });
  requestAnimationFrame(now => { before = now; frame(now); });
  sing(false);
}
start();
