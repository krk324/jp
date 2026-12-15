// Ten Oxherding Pictures. All distances are in the same 560 × 356 paper space.
(() => {
  'use strict';
  const figure = document.querySelector('.ox-scroll');
  if (!figure) return;
  const canvas = figure.querySelector('canvas');
  const screen = canvas.getContext('2d');
  if (!screen) return;

  // Each plate and its entry in the index share the same two lines.
  const scenes = [
    ['尋牛', '牛を探す', '500億円が一晩で消えた。<br>自分は、幸せだったんだろうか。'],
    ['見跡', '足跡を見つける', '哲学や宇宙論を読み漁り、<br>仏陀の教えに辿り着いた。'],
    ['見牛', '牛が姿を現す', '12日間の沈黙の中、ほんの一分。<br>痛む足にまで、ありがとうと思えた。'],
    ['得牛', '手綱をつかむ', '愛の感覚で生きると決めた。<br>それでも、まだ認められたかった。'],
    ['牧牛', '並んで歩く', '人の役に立ちたい。認められたい。<br>毎朝、坐って、その両方を見つめる。'],
    ['騎牛帰家', '牛に乗って帰る', 'この世が幻想なら、遊び尽くそう。<br>そう思って、芸人の養成所に入った。'],
    ['忘牛存人', '牛を忘れる', '真理を知りたくて、瞑想していた。<br>今は瞑想もせず、ただ朝の散歩をする。'],
    ['人牛倶忘', '人も牛も消える', '死の淵で、息を手放した。<br>私と世界の境目が、ふっと溶けた。'],
    ['返本還源', '水は流れ、花は咲く', '息をしている。<br>目の前に、家族がいる。'],
    ['入鄽垂手', '人の中へ帰る', 'お茶を飲みながら、<br>今日も誰かの物語を聞いている。']
  ];
  const { sin, cos, PI } = Math;
  const ink = '#1c1b19';
  const paper = '#f7f5f1';
  const ratio = 1.5;
  const w = 560, h = 356;
  canvas.width = w * ratio;
  canvas.height = h * ratio;
  function layer() {
    const sheet = document.createElement('canvas');
    sheet.width = canvas.width;
    sheet.height = canvas.height;
    const ctx = sheet.getContext('2d');
    ctx.scale(ratio, ratio);
    return ctx;
  }

  // Stationary, seeded brush fibres stay registered as figures move.
  let c, seed;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function place(x, y, scale = 1, angle = 0, reverse = false) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(reverse ? -scale : scale, scale);
  }
  function mark(d, opacity = 1, width = 0, color = ink) {
    const path = new Path2D(d);
    c.globalAlpha = opacity;
    if (width) {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.stroke(path);
    } else {
      c.fillStyle = color;
      c.fill(path);
    }
  }
  function dot(x, y, r, alpha, ry = r, angle = 0) {
    c.fillStyle = ink;
    c.globalAlpha = alpha;
    c.beginPath();
    c.ellipse(x, y, r, ry, angle, 0, 2 * PI);
    c.fill();
  }
  function scatter(x, y, dx, dy, count) {
    for (let i = 0; i < count; i++) {
      const v = random();
      dot(x + (random() - .5) * dx, y + (random() - .5) * dy * v,
        .28 + 1.6 * random() ** 4, .13 + .6 * random());
    }
  }

  // A single sweep, starting with a wet brush and finishing almost dry.
  function circle() {
    c = layer();
    seed = 12;
    c.strokeStyle = ink;
    for (let n = 0; n < 142; n++) {
      const fibre = random() - .5;
      const start = -.99 + random() * .24;
      const stop = 5.05 + random() * .39 - (n % 4 ? random() ** 2 * 2.6 : 0);
      c.lineWidth = .24 + 1.3 * random() ** 3;
      c.globalAlpha = .06 + random() * .34;
      c.beginPath();
      for (let a = start; a < stop; a += .024) {
        const pressure = (1.08 - (a + 1) / 8) * (14 - 9 * sin(a * 2 - 1.4));
        const r = 148 + fibre * pressure + 2.5 * sin(a * 3 + 1) + .94 * cos(a * 6)
          + .55 * sin(a * 13 + n) + random() * 1.14;
        c.lineTo(279 + r * cos(a), 175 + r * sin(a));
      }
      c.stroke();
    }
    for (let i = 0; i < 1600; i++) {
      const a = random() * PI * 2;
      const r = 148 + (random() - .5) * (9 + 58 * random() ** 3);
      dot(279 + r * cos(a), 175 + r * sin(a), .24 + random() ** 4 * 1.5, random() * .56);
    }
    return c.canvas;
  }

  // Broken lines in the ink, like the tooth of a sheet of washi.
  function grain() {
    c = layer();
    seed = 3077;
    for (let j = 0; j < 5400; j++) {
      const x = 125 + 310 * random();
      const y = 30 + 260 * random();
      dot(x, y, .35 + 1.05 * random() ** 4, random() ** 2 * .88, .69, -.33);
    }
    return c.canvas;
  }

  function reeds(x, y, scale, reverse = false) {
    place(x, y, scale, 0, reverse);
    for (let i = 0; i < 23; i++) {
      place(random() * 46 - 23, random() * 7, .2 + random() ** 2, random() * 1.5 - .42);
      mark('M0 0 Q6 -30 -18 -59 Q3 -32 0 0', .18 + random() * .57);
      if (i % 5 === 0) {
        mark('M1 0 Q3 -48 15 -72', .65, .85);
        mark('M13 -67 Q12 -82 28 -90 Q19 -72 13 -67', .52);
      }
      c.restore();
    }
    scatter(0, 0, 50, 11, 38);
    c.restore();
  }
  function bank(x, y, length) {
    place(x, y);
    c.scale(length / 250, 1);
    mark('M-16 3 Q46 -2 80 2 T189 1 L252 -3 Q198 10 108 8 T-16 3', .09);
    for (let i = 0; i < 58; i++) {
      const a = random() * 248;
      const b = 2 + random() ** 3 * 40;
      const v = (random() - .46) * 13 + 2 * sin(a / 50);
      dot(a, v, b, random() ** 2 * .63, .25 + random(), -.085 + .08 * random());
    }
    scatter(108, 1, 236, 26, 105);
    c.restore();
  }
  function blossom() {
    mark('M410 107 L372 123 L338 120 L303 137 L272 137 L224 156 L259 136 L284 133 L268 116 L240 109 L269 113 L289 132 L302 131 L338 112 L361 115 L377 87 L386 76 L375 108 L417 95Z', .92);
    mark('M366 110 L351 77 L328 53 L350 71 L356 57 L354 75 L372 95Z M334 116 L320 101 L317 75 L311 105 L329 121Z M271 138 L261 165 L237 185 L266 165 L276 137Z M255 144 L209 142 L180 158 L208 140 L248 140Z', .84);
    mark('M399 108 L371 116 L334 115 L298 136 M269 138 L256 162', .6, 1.8, paper);
    for (const [x, y] of [[200,145],[230,142],[248,110],[261,165],[281,130],[315,94],[337,115],[350,77],[369,104]]) {
      scatter(x, y, 38, 32, 26);
      for (let j = 0; j < 5; j++) {
        const a = j * PI * .4;
        dot(x + 5 * sin(a), y + 5 * cos(a), 4, .22 + .6 * random(), 3.4, -a);
      }
      dot(x, y, 2, .93);
    }
  }
  function landscape(i) {
    c = layer();
    seed = 31 + i;
    if (i === 7) return c.canvas;
    if (i < 6) {
      place(268, 123, .96, 0, i % 2 === 1);
      mark('M-128 54 L-68 14 L-56 19 L-22 -18 L-11 -12 L14 -44 L31 -23 L38 -25 L106 28 L27 5 L60 24 L-8 12 L-54 44Z', .055);
      mark('M-88 38 L-22 -17 L-34 3 L14 -44 L4 -20 L25 -27 L-41 30 L-29 5Z', .065);
      c.restore();
    }
    if (i === 8) {
      blossom();
      reeds(199, 247, .48);
      bank(179, 254, 70);
      bank(282, 212, 123);
      return c.canvas;
    }
    if (i === 6 || i === 9) {
      place(i === 6 ? 277 : 318, 108, i === 6 ? 1 : .72);
      mark('M-123 48 Q-78 29 -47 -23 L64 -11 Q75 17 124 32 L13 28 L-35 -8 L-78 42Z', .25);
      mark('M-130 49 Q-91 44 -45 -26 Q-65 16 -78 40Z M-48 -23 L60 -14 L70 -7 L-49 -16Z M-23 6 L8 21 L123 32 L7 32Z', .78);
      mark('M-78 40L-78 131L-74 127L-73 38 M101 31L100 119L96 121L95 30 M12 30L12 124L18 121L16 24Z', .69);
      mark('M-65 31L-44 -4L-4 26L-39 3Z M19 52H91V58H19Z M30 65H72V98H30Z', .2);
      scatter(12, 28, 200, 17, 90);
      c.restore();
    }
    bank(156, 243, 239);
    reeds(174, 237, i === 0 ? 1.22 : .68);
    reeds(381, 237, i === 2 ? 1.44 : .78, true);
    return c.canvas;
  }

  // Draw facing right in local space, then mirror the ox on the path home.
  function ox(x, scale, time, walk, pull = false) {
    const phase = time * 2.5;
    place(x, 244, scale, 0, true);
    const bob = walk ? sin(phase * 2) * 1.8 : sin(time * 2) * .85;
    for (const far of [true, false]) {
      for (const front of [true, false]) {
        const p = phase + (far ? PI : 0) + (front ? PI * .8 : 0);
        const stride = walk ? 10 * sin(p) : (far ? 1 : -1) * (front ? 12 : -20);
        const lift = walk ? 6 * Math.max(0, cos(p)) : 0;
        place(front ? 37 : -59, -63, 1, stride / -66);
        c.scale(1, 1 - lift / 63);
        mark(front
          ? 'M-13 -2 Q-12 18 -7 31 L-3 55 L-5 63 L10 63 L4 54 L5 30 Q13 17 12 1Z'
          : 'M-20 -12 Q-17 15 -21 23 L-11 32 L-8 56 L-9 63 L6 63 L0 54 L-4 29 Q9 14 12 -6Z',
          far ? .61 : .96);
        c.restore();
      }
    }
    place(0, bob);
    const sway = 9 * sin(phase * .61);
    mark('M-75 -92 C-106 -79 -78 -49 ' + (-101 + sway) + ' -25', .91, 2.6);
    place(-101 + sway, -25, 1, .3 - .055 * sway);
    mark('M1 -11 Q-9 -2 -3 12 L0 7 L2 11 Q6 -5 1 -11', .95);
    c.restore();
    const coat = c.createLinearGradient(-75, -104, 42, -46);
    coat.addColorStop(0, '#64605b');
    coat.addColorStop(.45, '#282521');
    coat.addColorStop(1, '#151412');
    mark('M-81 -49 C-98 -95 -76 -110 -51 -106 C-18 -101 -5 -112 18 -114 Q44 -119 58 -97 L75 -93 L71 -62 Q54 -47 52 -37 L41 -46 Q8 -22 -40 -41 L-53 -31 Q-50 -57 -59 -61 L-73 -43Z', .99, 0, coat);
    mark('M-76 -83 Q-76 -106 -40 -101 L-62 -100 L-46 -94 Q-66 -99 -76 -83 M-30 -99 Q-7 -99 22 -112 L0 -100 L19 -102 Q-13 -91 -30 -99', .44, 0, paper);
    mark('M-58 -83 Q-37 -82 -46 -56 Q-42 -78 -58 -83 M13 -50 Q25 -53 22 -83 L24 -99 Q38 -53 13 -50', .23, 0, paper);
    scatter(-36, -101, 87, 13, 44);
    scatter(0, -42, 75, 18, 36);
    const nod = (pull ? -.32 : .12) + .115 * sin(phase);
    place(52, -85, 1, nod);
    mark('M31 -8 Q52 -12 59 -41 Q62 -14 45 -4 M13 -11 Q-4 -14 -9 -45 Q-12 -14 8 -6', .94);
    mark('M7 -8 Q-10 -21 -21 -14 Q-8 1 10 1 M36 -7 Q59 -16 60 -11 Q53 0 37 0', .98);
    mark('M0 -9 Q11 -22 33 -15 L44 -8 Q45 9 57 19 Q63 32 46 37 L31 36 Q13 24 9 26 L-6 15Z', 1);
    mark('M11 -13 Q28 -19 38 -10 L23 -11 L34 -8 L16 -8 M34 2 L42 13 L40 4 M35 31 Q42 21 55 22 Q43 18 35 31', .44, 0, paper);
    mark('M17 3 Q22 0 27 4 Q21 7 17 3 M50 25 L54 27 L49 29Z', .94, 0, paper);
    c.restore();
    c.restore();
    c.restore();
    // Return the animated muzzle so that the rope stays on it as the ox nods.
    return [x - scale * (52 + 47 * cos(nod) - 26 * sin(nod)),
      244 + scale * (bob - 85 + 47 * sin(nod) + 26 * cos(nod))];
  }

  // Robe, kasa and staff. Hands and sleeves change with the action.
  function herder(x, y, scale, pose, time, reverse = false) {
    const walking = pose === 'walk' || pose === 'lead';
    const sitting = pose === 'sit' || pose === 'flute';
    const p = time * 2.5;
    const step = walking ? sin(p) * 10 : 0;
    const tilt = { tracks: .54, pull: -.29, look: -.12, greet: .16, sit: 0, flute: -.08 }[pose] ?? .1;
    place(x, y, scale, 0, reverse);
    if (!sitting) {
      for (const side of [-1, 1]) {
        const lift = walking ? Math.max(0, cos(p) * side) * 5 : 0;
        place(side * (walking ? 2 : 8), -48, 1, -side * (walking ? step / 50 : .17));
        c.scale(1, 1 - lift / 48);
        mark('M-10 -2L-5 22L-2 43L-4 48Q4 51 14 47L4 42L7 20L12 -2Z', side < 0 ? .62 : .98);
        c.restore();
      }
    } else {
      mark('M-21 -47 Q-46 -26 -35 -16 L35 -17 Q48 -39 13 -42Z', .94);
      if (pose === 'flute') mark('M18 -39 Q36 -41 31 -26 L22 2 L36 5 L12 7 L15 -27Z', .9);
    }
    const rise = -49 + (walking ? 1.5 * sin(2 * p) : sin(time * 2));
    // Lower the adult's hand to meet the smaller figure at the end.
    const motion = pose === 'greet' ? (reverse ? -.15 : .16) * (1 - cos(Math.min(PI, time * 1.2)))
      : walking ? .11 * sin(p) : 0;
    place(0, rise, 1, tilt);
    const cloth = c.createLinearGradient(-25, -35, 27, -52);
    cloth.addColorStop(0, '#242220');
    cloth.addColorStop(.72, '#46413b');
    cloth.addColorStop(1, '#1e1d1a');
    mark('M-3 -63 Q-16 -65 -23 -45 L-35 -21 L-23 -25 Q-24 0 -44 18 L-34 17 L-43 24 Q-13 14 3 24 L33 15 Q18 1 15 -26 Q21 -52 8 -61Z', .99, 0, cloth);
    mark('M-34 15 Q-19 -2 -15 -28 L-9 -22 L-18 4 L-16 -6Z M-5 -54 L7 -29 L8 -40 L13 -46 L7 -33Z M-24 -22L16 -25L14 -22L-19 -18Z M1 19 L8 -12 L13 11 L8 -2Z', .53, 0, paper);
    scatter(-31, 17, 30, 17, 25);
    mark('M-9 -82 Q6 -95 13 -80 L14 -74 L18 -70 L15 -69 L13 -61 L6 -62 L5 -51 L-7 -62Z', .96);
    if (pose !== 'sit') {
      place(1, -79, 1, .03 + sin(time * 1.6) * .035);
      mark('M-38 2 Q-23 -5 -3 -21 Q21 -8 38 0 Q21 5 -38 2', .98);
      mark('M-28 0L-4 -16L-20 -2 L-3 -13L-9 -2 L6 -11 L23 -2 L15 -4 L21 -1 Q7 -3 -28 0', .51, 0, paper);
      mark('M-18 2 Q7 43 20 1', .63, 1.2);
      c.restore();
    } else {
      dot(-9, -87, 6, .98);
    }
    if (pose === 'flute') {
      mark('M4 -53 Q14 -49 26 -64 L41 -63 L27 -55 L20 -31 L0 -36Z', .95);
      mark('M13 -68 L67 -59', 1, 3.2);
      mark('M4 -43 L29 -65 M18 -41 L42 -61', .92, 5);
      mark('M10 -44L22 -58', .62, 1.7, paper);
    } else if (pose === 'look') {
      mark('M-4 -55 L25 -86 L37 -82 L26 -78 L16 -45 L-3 -35Z', .94);
    } else if (pose === 'sit') {
      mark('M-7 -54 L9 -18 L32 3 L12 9 L-12 -4Z', .88);
      mark('M-7 -42Q-5 -12 19 -3', .5, 1.5, paper);
    } else {
      const arm = pose === 'lead' ? -1 : 1;
      place(0, -52, 1, motion, arm < 0);
      if (pose === 'greet') c.scale(1.17, 1);
      mark('M3 -6 L25 12 L43 6 L49 11 L29 18 L25 37 L5 28 L-5 11Z', .98);
      mark('M-4 3 L14 24 L24 29 L12 24Z', .62, 0, paper);
      if (pose === 'walk' || pose === 'tracks') {
        const reach = (52 * cos(tilt) - rise - 46 * sin(tilt + motion)) / cos(tilt + motion);
        mark('M44 -23L46 ' + reach, 1, 2.2);
        mark('M40 -17L46 -34L47 0Z', .85);
      }
      c.restore();
    }
    c.restore();
    c.restore();
    if (pose === 'lead' || pose === 'pull') {
      const grip = pose === 'lead' ? -45 : 45;
      return [x + (reverse ? -scale : scale) * (52 * sin(tilt) + grip * cos(tilt + motion) - 9 * sin(tilt + motion)),
        y + scale * (rise - 52 * cos(tilt) + grip * sin(tilt + motion) + 9 * cos(tilt + motion))];
    }
  }

  function prints(t) {
    for (let j = 0; j < 4; j++) {
      place(280 + 27 * j, 245 - j * 9 + (j % 2 ? 3 : -6), 1 - j * .11, .89);
      mark('M-1 8 Q-15 8 -3 -10 Q0 -4 -1 8 M1 8 Q14 8 3 -10 Q0 -4 1 8', Math.min(.94, .3 + Math.max(0, t * 3 - j)));
      c.restore();
    }
  }

  let backdrop, ring, texture;
  function painting(i, t, target) {
    if (backdrop?.index !== i) backdrop = {index: i, sheet: landscape(i)};
    c = target;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.clearRect(0, 0, w, h);
    c.globalAlpha = i === 7 ? .93 : .55;
    c.drawImage(ring, 0, 0, w, h);
    c.globalAlpha = 1;
    c.drawImage(backdrop.sheet, 0, 0, w, h);
    seed = 547;
    const stride = 13 * t;
    switch (i) {
      case 0:
        herder(223 + stride, 243, .96, 'walk', t);
        break;
      case 1:
        prints(t);
        herder(215, 243, .84, 'tracks', t);
        break;
      case 2:
        ox(368 - stride * .75, .76, t, true);
        reeds(390, 237, 1.32, true);
        herder(198, 243, .75, 'look', t);
        break;
      case 3:
      case 4: {
        const pull = i === 3;
        place(pull ? 0 : -stride, 0);
        const nose = ox(pull ? 330 : 348, .8, t, !pull, pull);
        const grip = herder(pull ? 201 : 223, 243, .74, pull ? 'pull' : 'lead', t, !pull);
        const sag = pull ? 0 : 32 + 5 * sin(t * 2.5);
        const mid = [(grip[0] + nose[0]) / 2, (grip[1] + nose[1]) / 2 + sag];
        mark('M' + grip + ' Q' + mid + ' ' + nose, .92, 2);
        c.restore();
        break;
      }
      case 5:
        place(-stride * .85, 0);
        ox(308, 1, t, true);
        herder(310, 160 + 1.8 * sin(t * 5), .8, 'flute', t, true);
        c.restore();
        break;
      case 6:
        herder(257, 259, .97, 'sit', t);
        break;
      case 7:
        return;
      case 8:
        for (let j = 0; j < 24; j++) {
          const a = t * .85 + j * 2;
          const width = 12 + 52 * random();
          const y = 216 + random() * 52;
          dot(227 + random() * 119 + 12 * sin(a), y, width, random() * .46, .46 + .38 * cos(a), -.034);
        }
        break;
      case 9:
        herder(231, 243, .92, 'greet', t);
        herder(337, 243, .76, 'greet', t, true);
        break;
    }
    // Airborne seeds and the last falling petals.
    seed = 471;
    for (let j = 0; j < 54; j++) {
      const a = (random() + t * .094) % 1;
      const x = 164 + random() * 190 + a * 40 + 6 * cos(14 * a + j);
      const y = 61 + a * 178;
      const size = i === 8 && j % 6 === 0 ? 4 : random() * 1.8;
      dot(x, y, size, .64 * sin(PI * a), .55 * size, 7 * a);
    }
  }

  const play = figure.querySelector('.ox-play');
  const status = figure.querySelector('[role="status"]');
  const title = figure.querySelector('.ox-name');
  const verse = figure.querySelector('.ox-verse');
  const count = verse.querySelector('.ox-number');
  const chapter = verse.querySelector('.ox-chapter');
  const caption = figure.querySelector('.ox-caption');
  const gallery = document.getElementById('ox-gallery');
  const list = gallery.querySelector('ol');
  const root = document.documentElement;
  const enabled = () => root.dataset.motion === 'on';
  const number = i => String(i + 1).padStart(2, '0');
  const transition = .72, reveal = 1.16, duration = 8;
  const stillTime = 1.65;
  let playing = enabled(), visible = false;
  let index = 0, elapsed = playing ? .35 : stillTime * 2;
  let arrival = playing ? .35 : reveal;
  let last = 0, frame = 0;

  function label() {
    const [name, description, lines] = scenes[index];
    title.textContent = name;
    count.textContent = number(index);
    chapter.textContent = index < 2 ? '成功を追う' : index < 8 ? '真理を追う' : 'また日常に';
    caption.innerHTML = lines;
    canvas.setAttribute('aria-label', '第' + (index + 1) + '図、' + name + '。' + description);
  }

  function playback(run) {
    playing = run;
    status.textContent = '';
    if (!playing) {
      arrival = reveal;
      elapsed = Math.min(elapsed, duration - transition);
    }
    sync();
  }

  function printScene(i, t, target) {
    if (!ring) {
      ring = circle();
      texture = grain();
    }
    painting(i, t, target);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'destination-out';
    c.drawImage(texture, 0, 0, w, h);
    c.globalCompositeOperation = 'source-over';
  }

  function smooth(progress) {
    const t = Math.max(0, Math.min(1, progress));
    return t * t * (3 - 2 * t);
  }

  function draw() {
    // Allow a longer reading time without walking beyond the circle.
    printScene(index, elapsed / 2, screen);
    // The verse follows the brush, then disappears with the ink.
    const exit = (duration - elapsed) / transition;
    title.style.opacity = smooth(Math.min(exit, arrival / .9));
    verse.style.opacity = smooth(Math.min(exit, (arrival - .26) / (reveal - .26)));
    // During a change of picture the ink lifts off the page, leaving the
    // circle visible. The new scene condenses from the same trail of flecks.
    const fade = Math.min(exit, arrival / transition);
    if (fade >= 1) return;
    const strength = 1 - smooth(fade);
    c.globalCompositeOperation = 'destination-out';
    c.globalAlpha = strength;
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = strength * .52;
    c.drawImage(ring, 0, 0, w, h);
    seed = 354;
    const wind = arrival < transition ? fade : -fade;
    for (let k = 0; k < 370; k++) {
      const p = random();
      const x = 172 + 216 * p + wind * random() * 42;
      const y = 186 + 32 * sin(p * 6 + wind) + (random() - .5) * 81 - wind * 15;
      dot(x, y, .3 + 1.6 * random(), strength * random() * .72);
    }
  }
  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (last && now - last < 1000 / 30 - 1) return;
    const delta = last ? Math.min(.1, (now - last) / 1000) : 0;
    last = now;
    if (playing) elapsed += delta;
    if (elapsed >= duration) {
      elapsed -= duration;
      arrival = 0;
      index = (index + 1) % scenes.length;
      label();
    }
    // Hold the eighth picture in silence between its two washes.
    if (index === 7 && arrival === reveal && elapsed < duration - transition) return;
    arrival = Math.min(reveal, arrival + delta);
    draw();
    if (!playing && arrival === reveal) cancelAnimationFrame(frame);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    play.toggleAttribute('data-still', !playing);
    play.setAttribute('aria-label', playing ? '一時停止する' : '再生する');
    if (!visible || document.hidden || gallery.open) return;
    draw();
    if (playing || arrival < reveal) frame = requestAnimationFrame(tick);
  }
  function choose(next) {
    playing = false;
    index = (next + scenes.length) % scenes.length;
    elapsed = stillTime * 2;
    arrival = enabled() ? 0 : reveal;
    label();
    status.textContent = canvas.getAttribute('aria-label') + '。' + caption.textContent;
    sync();
  }
  figure.querySelector('.ox-prev').addEventListener('click', () => choose(index - 1));
  figure.querySelector('.ox-next').addEventListener('click', () => choose(index + 1));
  play.addEventListener('click', () => playback(!playing));
  figure.addEventListener('keydown', event => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    choose(index + (event.key === 'ArrowRight' ? 1 : -1));
  });
  let startX = null;
  figure.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.target.closest('button')) return;
    startX = event.clientX;
    figure.setPointerCapture(event.pointerId);
  });
  figure.addEventListener('pointercancel', () => { startX = null; });
  figure.addEventListener('pointerup', event => {
    if (!event.isPrimary) return;
    if (startX !== null && Math.abs(event.clientX - startX) > 36) {
      choose(index + (event.clientX < startX ? 1 : -1));
    }
    startX = null;
  });

  // Only render thumbnails on the first visit, using the same ink as the main plate.
  function buildGallery() {
    const sheet = layer();
    const side = sheet.canvas.height;
    scenes.forEach(([name, , lines], i) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.innerHTML = '<span><span class="ox-heading"><span class="ox-number">' +
        number(i) + '</span>' + name + '</span>' + lines + '</span>';
      const thumb = document.createElement('canvas');
      thumb.width = thumb.height = 168;
      thumb.setAttribute('aria-hidden', 'true');
      printScene(i, stillTime, sheet);
      thumb.getContext('2d').drawImage(sheet.canvas, (sheet.canvas.width - side) / 2, 0,
        side, side, 0, 0, thumb.width, thumb.height);
      button.prepend(thumb);
      button.addEventListener('click', () => {
        gallery.close();
        choose(i);
      });
      item.append(button);
      list.append(item);
    });
  }
  figure.querySelector('.ox-open').addEventListener('click', () => {
    if (!list.childElementCount) buildGallery();
    list.querySelector('[aria-current]')?.removeAttribute('aria-current');
    list.children[index].querySelector('button').setAttribute('aria-current', 'step');
    gallery.showModal();
    gallery.scrollTop = 0;
    sync();
  });
  gallery.querySelector('.ox-gallery-head button').addEventListener('click', () => gallery.close());
  gallery.addEventListener('close', sync);
  new MutationObserver(() => playback(enabled())).observe(root, { attributeFilter: ['data-motion'] });
  document.addEventListener('visibilitychange', sync);
  label();
  figure.hidden = false;
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(figure);
})();
