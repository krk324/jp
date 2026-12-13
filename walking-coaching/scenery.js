(() => {
  'use strict';
  const tau = Math.PI * 2;
  const { sin, cos, PI, max, min, abs } = Math;
  const clamp = (x) => max(0, min(x, 1));
  const fract = (n) => n - Math.floor(n);
  const rand = (n) => fract(sin(n * 142.41 + 12.531) * 15382.431);
  function oval(c, x, y, w, h, color, rad = 0) {
    c.beginPath();
    c.ellipse(x, y, w, h, rad, 0, tau);
    c.fillStyle = color;
    c.fill();
  }
  function glow(c, x, y, r, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + '00');
    oval(c, x, y, r, r, g);
  }
  function canvas2D(node) {
    const c = node.getContext('2d');
    let w, h, scale;
    return () => {
      if (w !== node.clientWidth || h !== node.clientHeight) {
        w = node.clientWidth;
        h = node.clientHeight;
        scale = min(devicePixelRatio, 2, 2250 / max(w, h));
        node.width = Math.round(w * scale);
        node.height = Math.round(h * scale);
        c.setTransform(scale, 0, 0, scale, 0, 0);
        c.lineCap = 'round';
        c.lineJoin = 'round';
      }
      c.clearRect(0, 0, w, h);
      return { c, w, h };
    };
  }

  // Sun shafts use a low-resolution, procedural alpha layer. The tree strata are independent of the light.
  function lightThroughTrees(node) {
    const gl = node.getContext('webgl', { alpha: true, antialias: false, depth: false });
    if (!gl) return () => {};
    const program = gl.createProgram();
    function shader(type, source) {
      const s = gl.createShader(type);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return false;
      gl.attachShader(program, s);
      gl.deleteShader(s);
      return true;
    }
    if (
      !shader(gl.VERTEX_SHADER, 'attribute vec2 p; void main(){gl_Position=vec4(p,0.,1.);}') ||
      !shader(
        gl.FRAGMENT_SHADER,
        `
        precision highp float;
        uniform vec2 size, sun;
        uniform float t;
        float hash(vec2 p) {
          vec3 q = fract(p.xyx * .1031);
          q += dot(q, q.yzx + 33.33);
          return fract((q.x+q.y)*q.z);
        }
        float noise(vec2 v) {
          vec2 i = floor(v), f = fract(v);
          f = f*f*(3.-2.*f);
          return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                     mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
        }
        void main() {
          vec2 v = gl_FragCoord.xy / size;
          vec2 p = (vec2(v.x,1.-v.y)-sun)*vec2(size.x/size.y,1.);
          float a = atan(p.x,p.y+.22);
          float fog = noise(p*4.+vec2(.043*t,.018*t));
          float beam = noise(vec2(a*19.,t*.127));
          float lace = noise(vec2(a*85.,t*.105));
          float f = pow(beam,3.)*.46 + lace*beam*.19;
          f *= smoothstep(-1.12,-.61,a)*(1.-smoothstep(.12,.65,a));
          f *= smoothstep(-.05,.16,p.y)*(1.-smoothstep(.48,1.04,p.y));
          f += .38*exp(-3.6*length(p-vec2(-.084,.19)))*(.57+fog);
          f *= .66+fog*.6;
          gl_FragColor=vec4(vec3(.935,1.,.9)*f,f);
        }`
      )
    )
      return () => {};
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return () => {};
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const pos = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
    const loc = ['size', 'sun', 't'].map((name) => gl.getUniformLocation(program, name));
    return (w, h, x, y, t) => {
      if (gl.isContextLost()) return;
      const ratio = min(0.5, 740 / w);
      if (node.width !== Math.round(w * ratio) || node.height !== Math.round(h * ratio)) {
        node.width = Math.round(w * ratio);
        node.height = Math.round(h * ratio);
        gl.viewport(0, 0, node.width, node.height);
        gl.uniform2f(loc[0], node.width, node.height);
      }
      gl.uniform2f(loc[1], x / w, y / h);
      gl.uniform1f(loc[2], t);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }

  // The same seeded grove is projected in silver at the entrance and ink on paper inside.
  function seed(n) {
    return () => (n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296;
  }
  const bell = (r) => r() + r() + r() - 1.5;
  function buffer(w, h, density = 1) {
    const node = document.createElement('canvas');
    node.width = Math.ceil(w * density);
    node.height = Math.ceil(h * density);
    const c = node.getContext('2d');
    c.scale(density, density);
    return c;
  }
  function silver(c, x, y, r, stops) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    for (const [at, color] of stops) g.addColorStop(at, color);
    return g;
  }
  // A broken line of light leads from the near bank to the vanishing point.
  function pathX(u) {
    return 0.145 * sin(6.48 * u + 0.52) * u + 0.025 * sin(10 * u);
  }
  function grove(w, h, ox, oy, unit, layer) {
    const scale = min(devicePixelRatio, 1.5, 1880 / max(w, h));
    const ctx = buffer(w, h, scale);
    const r = seed(726 + 137 * layer);
    const far = layer === 0,
      middle = layer === 1;
    const size = unit / 1000;
    ctx.translate(ox, oy);
    ctx.scale(size, size);
    const left = -ox / size,
      right = (w - ox) / size,
      top = -oy / size,
      floor = (h - oy) / size;
    if (far) {
      ctx.fillStyle = '#090a0d';
      ctx.fillRect(left, top, right - left, floor - top);
      ctx.save();
      ctx.scale(1, 1.18);
      ctx.fillStyle = silver(ctx, 0, -130, 610, [
        [0, '#e8e9df'],
        [0.13, '#96a599'],
        [0.36, '#405448'],
        [0.72, '#15211c'],
        [1, '#0a0b0e'],
      ]);
      ctx.fillRect(left, top, right - left, floor - top);
      ctx.restore();
    }
    // Loose ink edges with brighter point clouds on the sides of the trunks facing the clearing.
    function tree(x, ground, width, dist, lean) {
      const face = x < 0 ? 1 : -1;
      const alpha = far ? 0.08 + 0.34 * dist : middle ? 0.65 + 0.29 * dist : 0.96;
      const dark = far ? '#141f1b' : middle ? '#0c1311' : '#080b0b';
      const sway = r() * tau;
      const axis = (y) =>
        x + lean * y + width * 0.27 * (sin(y * 0.009 + sway) - sin(sway)) + width * 0.08 * sin(y * 0.024 + sway);
      const thick = (y) =>
        width * (0.41 + 0.57 * Math.exp(-y * 0.036) + 0.038 * sin(y * 0.021 + sway) + 0.018 * cos(y * 0.11));
      const length = ground - top + 40;
      ctx.beginPath();
      for (let y = 0; y <= length; y += 4) ctx.lineTo(axis(y) - thick(y), ground - y);
      for (let y = length; y > 0; y -= 4) ctx.lineTo(axis(y) + thick(y), ground - y);
      ctx.closePath();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = dark;
      ctx.fill();

      function branch(bx, by, angle, len, rad, depth) {
        const ex = bx + len * cos(angle),
          ey = by - len * sin(angle);
        const mx = 0.5 * (bx + ex) + 0.12 * len * bell(r),
          my = 0.5 * (by + ey) + 0.19 * len * bell(r);
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo(mx, my, ex, ey);
        ctx.strokeStyle = dark;
        ctx.lineWidth = rad;
        ctx.globalAlpha = alpha * (0.54 + 0.37 * r());
        ctx.stroke();
        if (depth > 0) {
          branch(ex, ey, angle + bell(r) * 0.52, len * (0.6 + 0.25 * r()), rad * 0.57, depth - 1);
          branch(
            mx * 0.5 + ex * 0.39 + bx * 0.11,
            my * 0.5 + ey * 0.39 + by * 0.11,
            angle + (r() < 0.5 ? -1 : 1) * (0.34 + r() * 0.65),
            len * (0.36 + 0.39 * r()),
            rad * 0.42,
            depth - 1
          );
        }
        if (depth < 2) {
          const cluster = layer === 2 ? 34 : layer === 1 ? 24 : 14;
          for (let i = 0; i < cluster; i++) {
            const px = ex + bell(r) * cluster * 1.38,
              py = ey + bell(r) * cluster * 0.65;
            const dot = 0.34 + r() ** 3 * cluster * 0.078;
            ctx.globalAlpha = alpha * (0.23 + r() * 0.76);
            ctx.fillStyle = r() < 0.13 ? '#e5e5e0' : dark;
            ctx.fillRect(px, py, dot * (0.9 + r() * 0.4), dot * 0.98);
          }
        }
      }
      const count = far ? 3 : middle ? 7 : 11;
      for (let i = 0; i < count; i++) {
        const y = length * (0.37 + 0.65 * r());
        const a = 0.26 + r() * 0.79;
        branch(
          axis(y),
          ground - y,
          r() > 0.53 ? a : PI - a,
          (24 + width * 1.45) * (r() * 0.85 + 0.4),
          max(0.48, width * 0.098),
          far ? 2 : 3
        );
      }
      const flecks = far ? 230 : middle ? 1580 : 3420;
      for (let i = 0; i < flecks; i++) {
        const y = r() * length,
          rim = thick(y);
        const bx = axis(y) + face * rim * (1 - 1.68 * r() ** 4) + bell(r) * (0.5 + r() ** 5 * width * 0.71);
        ctx.globalAlpha =
          (far ? 0.09 : middle ? 0.32 : 0.47) * r() * (0.64 + 0.35 * sin(0.04 * y + sway) + 0.24 * r());
        ctx.fillStyle = r() < 0.69 ? '#e5e3db' : '#748c7a';
        const dot = 0.37 + r() ** 5 * 1.83;
        ctx.fillRect(bx, ground - y, dot, dot * (1 + r()));
      }
      // Roots and needles break up the silhouette of the bank.
      for (let i = 0; i < flecks * 0.56; i++) {
        const dx = bell(r) * (width * 2.6 + 18);
        const y = ground + bell(r) * (9 + width * 0.29) - 0.09 * abs(dx);
        const dot = 0.48 + r() ** 5 * 3.4;
        ctx.globalAlpha = alpha * r();
        ctx.fillStyle = r() < 0.18 ? '#d1d2d2' : dark;
        ctx.fillRect(x + dx, y, dot, dot);
      }
      ctx.globalAlpha = 1;
    }

    const n = far ? 74 : middle ? 16 : 6;
    for (let i = 0; i < n; i++) {
      const v = i / n,
        side = i % 2 ? 1 : -1;
      const a = (far ? 26 : middle ? 128 : 290) + (far ? 290 : middle ? 318 : 274) * (v + r() * 0.07);
      const y = (far ? -0.3 : middle ? 35 : 107) + v * (far ? 32 : middle ? 70 : 132);
      tree(
        side * a,
        y,
        (far ? 2 : middle ? 8 : 32) + (far ? 10 : middle ? 23 : 47) * (0.36 * r() + v * 0.84),
        v,
        side * (r() * 0.14 - 0.052)
      );
    }
    if (far) {
      // Fog holds a deliberate empty space between the trees.
      ctx.fillStyle = silver(ctx, 4, -40, 288, [
        [0, '#f3f2ead9'],
        [0.35, '#cfdfce2a'],
        [1, '#aaaab000'],
      ]);
      ctx.fillRect(-330, -350, 660, 640);
      const bank = ctx.createLinearGradient(0, -36, 0, 194);
      bank.addColorStop(0, '#090a0d00');
      bank.addColorStop(0.36, '#0c0d11cd');
      bank.addColorStop(1, '#090a0d');
      ctx.fillStyle = bank;
      ctx.fillRect(left, -36, right - left, floor + 50);
      ctx.save();
      ctx.scale(1, 0.23);
      ctx.fillStyle = silver(ctx, 0, 80, 535, [
        [0, '#eeeae6a3'],
        [0.46, '#7696843a'],
        [1, '#a4a6a800'],
      ]);
      ctx.fillRect(-600, -600, 1200, 1200);
      ctx.restore();
    }
    // Receding banks and their hanging filaments. Each stratum moves at a different speed.
    const dots = far ? 44200 : middle ? 27500 : 15700;
    for (let i = 0; i < dots; i++) {
      const a = r(),
        u = far ? a * 0.54 : middle ? 0.21 + a * 0.68 : 0.54 + a * 0.97;
      const m = r() < 0.48 ? -1 : 1;
      const bank = r() < 0.59;
      const lane = pathX(u) * 500;
      const strand = Math.floor(r() * 61);
      const s = bank ? m * (25 + u * 114 + 420 * r() ** 2) : bell(r) * (23 + u * 110);
      const x = lane + s;
      const y =
        u * 260 -
        (bank ? abs(s) * (0.12 + 0.045 * sin(strand)) * (1 + 0.55 * cos(s * 0.025 + u * 11)) : 0) +
        bell(r) * (bank ? 32 : 6) +
        4 * sin(0.014 * x + strand * 0.44);
      if (x < left || x > right || y > floor) continue;
      const bright = r() ** 3;
      const radius = (0.49 + r() ** 6 * (1.4 + u * 0.55)) * (0.76 + u * 0.36);
      ctx.globalAlpha =
        (bank ? 0.5 : 0.96) * (0.12 + 0.85 * bright) * max(0.08, 1 - abs(x) * 0.0016) * (layer === 2 ? 0.77 : 1);
      ctx.fillStyle = bank && r() < 0.36 ? '#060708' : '#f6f6ee';
      ctx.fillRect(x, y, radius, radius * (bank ? 1 : 0.72));
    }
    return ctx.canvas;
  }

  // A cloud of particles on a walking skeleton. No fixed outline, face or clothing.
  const dust = [];
  {
    const r = seed(842);
    for (let i = 0; i < 1900; i++) {
      const part = r(),
        f = r(),
        side = r() < 0.5 ? -1 : 1;
      const angle = tau * r(),
        edge = sin(angle) * (0.65 + 0.35 * r());
      const loose = r() ** 8;
      let x = 0,
        y = 0,
        limb = 0;
      if (part < 0.16) {
        x = 0.056 * edge * Math.sqrt(1 - (2 * f - 1) ** 2);
        y = f * 0.147;
      } else if (part < 0.58) {
        y = 0.138 + f * 0.42;
        x = (0.038 + 0.08 * clamp(f * 8) - 0.032 * sin(f * PI)) * edge;
      } else if (part < 0.72) {
        limb = -1;
        x = side * (0.102 + 0.028 * sin(f * 2.6)) + 0.021 * edge;
        y = 0.19 + 0.36 * f;
      } else {
        limb = 1;
        x = side * (0.048 + 0.015 * f) + (0.049 - 0.03 * f) * edge;
        y = 0.51 + 0.48 * f;
      }
      x += bell(r) * (0.008 + loose * 0.21);
      y += bell(r) * (0.005 + loose * 0.09);
      dust.push({
        x,
        y,
        limb,
        side,
        f,
        phase: angle,
        loose,
        radius: 0.003 + 0.009 * r(),
        a: (0.15 + 0.85 * abs(edge) ** 2) * (1 - loose * 0.8),
      });
    }
  }
  function walker(c, x, y, height, t, ink = false) {
    const step = sin(t),
      opacity = c.globalAlpha;
    c.save();
    c.translate(x, y);
    c.scale(height, height);
    c.fillStyle = ink ? '#17171a' : '#0a0b10';
    for (let i = 0; i < dust.length; i++) {
      const p = dust[i],
        k = p.side * step * p.limb;
      const sweep = p.f * k,
        air = p.loose * sin(t * 0.41 + p.phase);
      const bx = p.x + 0.012 * step * (1 - p.y) + sweep * 0.041 + air * 0.042;
      const by =
        p.y - 1 + 0.009 * cos(2 * t) * (1 - p.y) - (p.limb === 1 ? max(0, sweep) * 0.062 : 0) + air * 0.026;
      const d = p.radius + 0.003;
      c.globalAlpha = min(1, 0.45 + p.a) * opacity;
      c.fillRect(bx, by, d * 1.25, d * 1.31);
    }
    if (!ink) {
      c.fillStyle = '#fcfbf5';
      for (let i = 0; i < dust.length; i += 2) {
        const p = dust[i],
          k = p.side * step * p.limb;
        const sweep = p.f * k,
          air = p.loose * sin(t * 0.41 + p.phase);
        const bx = p.x + 0.012 * step * (1 - p.y) + sweep * 0.041 + air * 0.042;
        const by =
          p.y - 1 + 0.009 * cos(2 * t) * (1 - p.y) - (p.limb === 1 ? max(0, sweep) * 0.062 : 0) + air * 0.026;
        c.globalAlpha = p.a * 0.84 * opacity;
        c.fillRect(bx, by, p.radius * 0.85, p.radius);
      }
    }
    c.restore();
  }
  function forest(el) {
    const draw = canvas2D(el.querySelector('.woodland'));
    const rays = lightThroughTrees(el.querySelector('.light'));
    let strata = [],
      key = '',
      mx = 0,
      my = 0,
      tx = 0,
      ty = 0,
      season = 1,
      weather = 0,
      last = 0;
    const particles = Array.from({ length: 720 }, (_, i) => ({
      z: rand(i + 13),
      x: rand(i + 51) - 0.5,
      phase: i * 0.5171,
    }));
    el.addEventListener(
      'pointermove',
      (e) => {
        tx = e.clientX / innerWidth - 0.5;
        ty = e.clientY / innerHeight - 0.5;
      },
      { passive: true }
    );
    el.addEventListener('pointerleave', () => {
      tx = ty = 0;
    });
    return (t, paused) => {
      const top = el.getBoundingClientRect().top;
      const { c, w, h } = draw();
      if (!w || !h) return;
      const portrait = w <= 800 && (h > 590 || h > w);
      const unit = portrait ? min(w * 1.57, h * 0.73) : min(h * 1.06, w * 0.87);
      const ox = w * (portrait ? 0.697 : 0.668);
      const oy = h * (portrait ? 0.529 : 0.543);
      if (key !== w + 'x' + h) {
        key = w + 'x' + h;
        strata = [0, 1, 2].map((i) => grove(w, h, ox, oy, unit, i));
      }
      const p = paused ? 0 : clamp(-top / h);
      const target = +el.dataset.season;
      season = paused ? target : season + (target - season) * 0.055;
      weather +=
        min(0.08, t - last) *
        (0.014 + 0.011 * abs(season - 1)) *
        (season < 0.5 ? -0.56 : season > 2.5 ? 1.32 : 0.47);
      last = t;
      mx = paused ? 0 : mx + (tx - mx) * 0.065;
      my = paused ? 0 : my + (ty - my) * 0.065;
      c.save();
      c.translate(ox, oy);
      for (let i = 0; i < 3; i++) {
        const speed = [0.12, 0.29, 0.61][i];
        const k = 1.016 + speed * p;
        c.save();
        c.translate(-mx * unit * 0.071 * speed, -my * unit * 0.037 * speed);
        c.scale(k, k);
        c.drawImage(strata[i], -ox, -oy, w, h);
        c.restore();
      }
      const light = clamp(season - 2) * 1.1 + 0.47 * clamp(1 - season);
      c.fillStyle = silver(c, 0, -unit * 0.084, unit * 0.42, [
        [0, '#eeeeec'],
        [1, '#eeeef000'],
      ]);
      c.globalAlpha = 0.045 + light * 0.31 + 0.04 * sin(0.53 * t);
      c.fillRect(-ox, -oy, w, h);
      c.globalAlpha = 1;
      const d = 0.158 - p * 0.107;
      const height = unit * (0.176 - p * 0.08);
      const x = (pathX(d / 0.26) * 0.27 + 0.016) * unit;
      const y = d * unit;
      c.save();
      c.translate(x, y);
      c.scale(1, 0.57);
      c.fillStyle = silver(c, 0, -height * 0.28, height * 1.24, [
        [0, '#ededea58'],
        [1, '#e4e5ed00'],
      ]);
      c.fillRect(-height * 1.3, -height * 1.7, height * 2.6, height * 3);
      c.restore();
      const stride = 3.54 * t + p * 38;
      for (const side of [-1, 1]) {
        const cx = x + side * 0.202 * height,
          cy = y - side * 0.04 * height;
        const a = stride + (side === 1 ? 1.19 : 0);
        for (let j = 0; j < 235; j++) {
          const u = rand(j + 295 * side);
          const dx = (rand(j + 735) - 0.5) * height * (0.23 + u * 0.21);
          c.fillStyle = '#17181b';
          c.globalAlpha = 0.65 * (1 - u);
          c.fillRect(cx + dx + side * u * height * 0.09, cy + height * u * 0.75, 1 + rand(j) * 2, 0.82);
        }
        c.globalAlpha = 1;
        walker(c, cx, cy, height * (side === 1 ? 1 : 0.94), a);
      }
      // Wind, precipitation and depth change with the four seasons.
      c.fillStyle = '#fffef7';
      for (let i = 0; i < particles.length; i++) {
        const { z, x, phase } = particles[i],
          rate = 0.23 + z * 0.6;
        const d = fract(phase + weather * rate);
        const breeze = 1 - abs(2 - season);
        const dx = x * unit * 1.25 + sin(t * rate + i) * (0.024 + max(0, breeze) * 0.07) * unit - mx * 37 * z;
        const dy = (d - 0.63) * unit + cos(t * 0.36 + i) * 10 + my * 19 * z;
        const r = (0.34 + z ** 6 * (1.24 + abs(season - 1) * 0.56)) * (0.94 + 0.11 * season);
        const a = (0.16 + 0.43 * (0.5 + 0.5 * cos(i + t * rate * 3))) * clamp(1 - abs(d - 0.5) ** 4 * 16);
        c.globalAlpha = a;
        if (i % 46 === 0) {
          glow(c, dx, dy, r * 5, '#f6f5ee6e');
          c.fillStyle = '#fffef7';
        }
        if (season > 2.5 && r > 1.7) oval(c, dx, dy, r * 0.65, r * 0.65, '#fffef7');
        else c.fillRect(dx, dy, r * (1 + 0.68 * max(0, breeze)), r);
      }
      c.restore();
      rays(w, h, ox + (0.14 + mx * 0.175) * unit, oy - unit * (0.46 + 0.04 * my), t);
    };
  }
  // The same ink flecks change from a forest to breath, then to two intersecting voices.
  const flecks = (() => {
    const r = seed(3318);
    return Array.from({ length: 6600 }, (_, i) => {
      const s = r() < 0.5 ? -1 : 1;
      const trunk = i % 38;
      const axis = rand(trunk) * 162 + 39;
      const high = 180 - abs(axis - 101) * 0.5;
      const v = r(),
        y = 85 + axis * 0.25 - v * high * 1.59;
      let x = (axis + sin(trunk) * y * 0.073 + bell(r) * (3 + 6 * r() ** 2)) * s;
      if (v > 0.67) x += bell(r) * 70 * (v - 0.67);
      const u = r(),
        near = r() ** 1.8;
      const ground = r() < 0.37;
      const walk = ground ? [(r() - 0.5) * (230 + near * 200) + near * 25, 66 + near * 81 + bell(r) * 5] : [x, y];
      const walkInk = ground ? 1 - abs(walk[0]) * 0.0039 : 1.14 - abs(y) * 0.002;
      const a = u * 5.94 + 0.64,
        bristle = i % 29;
      const variation =
        (7.5 + 9 * cos(a + 2.66)) * (0.62 * sin(bristle * 3 + a * 4) + bell(r) * (0.52 + 2.75 * r() ** 6));
      const radius = 135 + variation + 4.5 * sin(a * 3 + 1.4) + 3 * cos(6 * a);
      const breath = [radius * cos(a), radius * sin(a)];
      const theta = r() * tau;
      const rr = 110 + (7 + 6 * sin(theta)) * bell(r) * (0.42 + 2 * r() ** 7);
      const talk = [s * 72 + rr * cos(theta), rr * sin(theta) + s * 19];
      const ripple = r() < 0.2;
      if (ripple) {
        const d = near * 192;
        breath[0] = cos(theta) * d;
        breath[1] = 104 + sin(theta) * d * 0.162;
      }
      return {
        walk,
        breath,
        talk,
        walkInk,
        theta,
        u,
        s,
        ripple,
        a: 0.18 + 0.8 * r() ** 2,
        spread: bell(r),
        d: 0.49 + r() ** 3 * 1.56,
      };
    });
  })();
  function onPaper(c, t, phase, amount = 1) {
    const a = clamp(phase),
      b = clamp(phase - 1);
    const free = sin(phase * PI) ** 2;
    const breathing = 1 + 0.064 * sin(t * 0.86);
    const response = sin(t * 0.62) * 12;
    c.save();
    c.fillStyle = '#121315';
    for (const p of flecks) {
      const wave = cos(t * 0.61 + p.theta);
      const ringScale = p.ripple ? 1 + 0.25 * sin(t * 1.06 + p.u) : breathing;
      const x = p.walk[0] * (1 - a) + p.breath[0] * ringScale * (a - b) + (p.talk[0] + p.s * response) * b;
      const y = p.walk[1] * (1 - a) + p.breath[1] * ringScale * (a - b) + p.talk[1] * b;
      const fade = clamp((224 - abs(x)) * 0.026) * clamp((197 - abs(y)) * 0.026);
      const intensity = clamp(p.walkInk) * (1 - a) + (p.ripple ? 0.42 : 1 - 0.79 * p.u ** 7) * (a - b) + 0.85 * b;
      c.globalAlpha = clamp(p.a * fade * intensity * amount);
      const scatter = p.spread * (2.6 + free * 91);
      c.fillRect(x + scatter * wave, y + scatter * sin(p.theta + t * 0.32), p.d, p.d * (1 + 1.22 * (1 - a)));
    }
    if (a < 1) {
      c.globalAlpha = amount * (1 - a);
      for (const side of [-1, 1]) {
        c.save();
        c.translate(side * 20, 94 + side * 4);
        c.scale(1 - a * 0.9, 1 - a * 0.9);
        walker(c, 0, 0, side < 0 ? 91 : 86, t * 3.16 + side * 0.62, true);
        c.restore();
      }
    }
    c.restore();
  }
  function journal(el) {
    const draw = canvas2D(el.querySelector('canvas'));
    const label = el.querySelector('b');
    const chapters = [...document.querySelectorAll('.steps article')];
    let phase = -1,
      current = -1;
    return (t, paused) => {
      const target = innerHeight * (innerWidth <= 800 ? 0.63 : 0.53);
      // Carry the ink through the space between chapters in both scroll directions.
      const span = innerHeight * (innerWidth <= 800 ? 0.13 : 0.21);
      let journey = 0;
      for (let i = 1; i < chapters.length; i++) {
        const u = clamp(0.5 + (target - chapters[i].getBoundingClientRect().top) / (2 * span));
        journey += u * u * (3 - 2 * u);
      }
      const index = Math.round(journey);
      if (index !== current) {
        label.textContent = '0' + (index + 1);
        current = index;
      }
      if (paused) phase = index;
      else phase = phase < 0 || abs(phase - journey) < 0.002 ? journey : phase + (journey - phase) * 0.165;
      const { c, w, h } = draw();
      const scale = min(w / 489, h / 483);
      c.save();
      c.translate(w / 2, h * 0.455);
      c.scale(scale, scale);
      onPaper(c, t, phase);
      c.restore();
    };
  }

  // Fine strands converge and loosen as the reader goes through the approach.
  function meadow(el) {
    const draw = canvas2D(el);
    const r = seed(3801);
    const field = Array.from({ length: 3600 }, () => {
      const x = bell(r) * 157;
      return {
        x,
        phase: r() * tau,
        band: Math.floor(r() * 19) / 19,
        drift: bell(r) * 6,
        size: 0.6 + r() ** 3 * 1.26,
        opacity: r() * 0.67,
      };
    });
    return (t) => {
      const { c, w, h } = draw();
      const k = min(w / 353, h / 215);
      c.save();
      c.translate(w * 0.5, h * 0.5);
      c.scale(k, k);
      c.fillStyle = '#19191b';
      for (const p of field) {
        const y = p.band * 76 - 38;
        const wave = sin(p.x * 0.021 + t * 0.4 + p.band * 2.65);
        c.globalAlpha = clamp(p.opacity * (1 - (p.x / 172) ** 2));
        c.fillRect(
          p.x,
          y * (0.7 + 0.54 * cos(t * 0.39 + p.x * 0.019)) + wave * 40 + p.drift * sin(p.phase + t * 0.39),
          p.size,
          p.size
        );
      }
      c.restore();
    };
  }
  // A reflected band of silver over dark water. Taps create expanding wave fronts.
  function pond(el) {
    const draw = canvas2D(el);
    const rings = [];
    let now = 0,
      last = -9;
    function drop(x, y, at) {
      rings.push({ x, y, at });
      if (rings.length > 5) rings.shift();
    }
    el.addEventListener('pointerdown', (e) => {
      const bounds = el.getBoundingClientRect();
      drop((e.clientX - bounds.left) / bounds.width, (e.clientY - bounds.top) / bounds.height, now);
    });
    const r = seed(874);
    const water = Array.from({ length: 11600 }, (_, i) => {
      const lane = i % 126;
      return {
        x: r() < 0.7 ? bell(r) * 0.68 : (r() - 0.5) * 2,
        z: (lane + 0.28 * bell(r)) / 126,
        seed: r() * tau,
        shine: r() ** 3,
        radius: 0.38 + r() ** 3 * 1.6,
      };
    });
    return (t, paused) => {
      const { c, w, h } = draw();
      now = t;
      const mobile = w <= 700;
      const cx = w * (mobile ? 0.72 : 0.696),
        cy = h * (mobile ? 0.57 : 0.405);
      const unit = min(1.58 * w, h * 1.74),
        k = unit / 1000;
      if (paused) rings.length = 0;
      if (paused || t - last > 5.6) {
        last = t;
        drop(cx / w, (cy + unit * 0.09) / h, t - 1.1);
      }
      while (rings.length && t - rings[0].at > 6) rings.shift();
      c.save();
      c.translate(cx, cy);
      c.fillStyle = silver(c, 0, 0, unit * 0.47, [
        [0, '#465c50'],
        [0.37, '#1e2a26'],
        [1, '#0d0e1100'],
      ]);
      c.fillRect(-cx, -cy, w, h);
      c.scale(k, k);
      c.fillStyle = '#f8f7f4';
      for (const p of water) {
        const x = p.x * (580 + 690 * p.z),
          y = p.z ** 2 * 375 - 25;
        const shimmer = sin(x * 0.016 + p.z * 40 - t * 0.74 + 1.7 * cos(p.z * 17 + t * 0.28));
        const crest = cos(x * 0.023 + p.z * 58 + t * 0.95);
        const height = shimmer * (3 + 22 * p.z) + crest * (2 + 8 * p.z);
        const ref = 0.34 + 0.92 * Math.exp(-(x * x) / (1250 + 79000 * p.z * p.z));
        c.globalAlpha = clamp((0.18 + p.shine) * (0.43 + 0.57 * shimmer ** 2) * ref * (1 - p.z ** 3));
        c.fillRect(x + 2 * sin(p.seed + t * 0.72), y + height, p.radius * (1.47 + p.z * 1.66), p.radius * 0.95);
      }
      c.restore();
      for (const drop of rings) {
        const age = t - drop.at;
        c.save();
        c.translate(drop.x * w, drop.y * h);
        c.scale(k, k * 0.34);
        for (let j = 0; j < 5; j++) {
          const q = clamp((age - j * 0.23) / 4.8);
          if (q === 0 || q === 1) continue;
          const radius = 380 * (1 - (1 - q) ** 2);
          c.globalAlpha = (1 - q) * 0.78;
          c.beginPath();
          c.ellipse(0, 0, radius, radius, 0, 0, tau);
          c.strokeStyle = '#eeeeeac4';
          c.lineWidth = 1.45;
          c.stroke();
          c.fillStyle = '#ffffff';
          for (let i = 0; i < 260; i++) {
            const a = i * 2.4 + j,
              d = radius + 4 * sin(i * 0.13 + t * 2);
            c.globalAlpha = (1 - q) * (0.53 + 0.46 * sin(i * 7));
            c.fillRect(d * cos(a), d * sin(a), 1.8, 3.3);
          }
        }
        c.restore();
      }
    };
  }
  function interlude(el) {
    const draw = canvas2D(el);
    const section = el.closest('.story');
    const points = Array.from({ length: 1400 }, (_, i) => {
      const block = i % 18,
        column = Math.floor(i / 18) % 5,
        height = 48 + rand(block + 12) * 103;
      const angle = rand(i + 328) * tau;
      const radius = 76 + 19 * (rand(i + 45) - 0.5) + 6 * sin(angle * 2.2) + 4 * rand(i);
      const x = rand(i + 40) * 338 - 169;
      return {
        city: [(block - 9) * 18 + column * 3.15, 76 - rand(i + 123) * height],
        ring: [cos(angle) * radius, sin(angle) * radius, (rand(i + 12) - 0.5) * 40],
        hills: [x, 68 + 26 * sin(0.024 * x) + 14 * cos(0.06 * x) - rand(i + 912) * 68],
        seed: rand(i + 345),
        phase: angle,
      };
    });
    const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
    const mix = (a, b, k) => a * (1 - k) + b * k;
    return (t, paused) => {
      const bounds = section.getBoundingClientRect();
      const { c, w, h } = draw();
      const prog = paused
        ? 0.38
        : clamp((innerHeight * 0.35 - bounds.top) / (bounds.height * (innerWidth > 800 ? 0.7 : 0.22)));
      const a = ease((prog - 0.04) * 4.2),
        b = ease((prog - 0.5) * 3.5);
      const spread = sin(PI * a) + sin(PI * b);
      const turn = sin(t * 0.41) * 0.4 + spread * 1.2;
      const scale = min(w / 385, h / 251);
      const ct = cos(turn),
        st = sin(turn);
      c.save();
      c.translate(w / 2, h / 2);
      c.scale(scale, scale);
      for (const v of points) {
        const wave = sin(v.phase * 3 + t * 0.72);
        const x = v.ring[0] * ct - v.ring[2] * st;
        const depth = v.ring[0] * st + v.ring[2] * ct;
        const perspective = 355 / (370 - depth);
        const u = mix(mix(v.city[0], x * perspective, a), v.hills[0], b);
        const y = mix(mix(v.city[1], v.ring[1] * perspective, a), v.hills[1], b);
        const r = (0.41 + v.seed * 1.12) * perspective;
        const px = u + wave * (b * 3.2 + spread * 21);
        const py = y + cos(t * 0.74 + v.phase) * (a * 3.5 + spread * 33);
        c.fillStyle = v.seed > 0.63 ? '#1b1b1a' : v.seed > 0.26 ? '#494944' : '#959592';
        c.fillRect(px, py, r * 1.5, r * 1.54);
      }

      c.restore();
    };
  }

  // A private, locally generated keepsake. Nothing is sent to the application form.
  function keepsake(question, chapter) {
    const sheet = document.querySelector('.postcard canvas');
    sheet.width = 1080;
    sheet.height = 1440;
    const c = sheet.getContext('2d');
    c.fillStyle = '#f8f7f4';
    c.fillRect(0, 0, 1080, 1440);
    c.textAlign = 'center';
    c.fillStyle = '#565551';
    c.font = '25px Georgia,serif';
    c.fillText('M E I J I   J I N G U     /     M O R N I N G   W A L K', 540, 106);
    c.save();
    c.translate(540, 492);
    c.scale(1.42, 1.42);
    onPaper(c, 3.14, chapter % 3);
    c.restore();
    c.font = '32px Walk,serif';
    c.fillText('散歩のおともに、ひとつの問い。', 540, 920);
    const lines = question.split('|');
    sheet.setAttribute('aria-label', lines.join(''));
    c.fillStyle = '#1b1b1b';
    c.font = '51px Walk,serif';
    lines.forEach((line, i) => c.fillText(line, 540, 1020 + i * 80, 942));
    c.font = '30px Walk,serif';
    c.fillText('河畠 輝　・　瞑想散歩コーチング', 540, 1334);
    const seal = document.querySelector('footer .hanko');
    if (seal.naturalWidth) c.drawImage(seal, 810, 1303, 37, 37);
    const dialog = sheet.closest('dialog');
    const link = dialog.querySelector('a');
    link.download = 'morning-walk-0' + (chapter + 1) + '.png';
    link.href = sheet.toDataURL('image/png');
    dialog.showModal();
  }
  // The last page dissolves from paper into graphite. Two figures continue over the ridge.
  function dusk(el) {
    const draw = canvas2D(el);
    let width = 0,
      height = 0,
      field;
    function ridge(w, h) {
      const c = buffer(w, h, min(2, devicePixelRatio));
      const r = seed(446);
      const horizon = c.createLinearGradient(0, 0, 0, h);
      horizon.addColorStop(0, '#fff');
      horizon.addColorStop(0.17, '#fcfcfb');
      horizon.addColorStop(0.59, '#c8c8c8');
      horizon.addColorStop(0.8, '#2a2b2e');
      horizon.addColorStop(1, '#101113');
      c.fillStyle = horizon;
      c.fillRect(0, 0, w, h);
      for (let n = 0; n < 5; n++) {
        const tone = ['#a6afa8', '#7c8c82', '#54665c', '#2d3934', '#101113'][n];
        const yAt = (x) => {
          const u = (x - w * 0.49) / w;
          return (
            h *
            (0.555 +
              n * 0.048 -
              (0.28 - 0.024 * n) * abs(u) * 1.5 +
              0.071 * sin(u * 14 + n) * sin(u * 4) +
              0.04 * sin(u * 28 + n * 3) * abs(u))
          );
        };
        c.beginPath();
        c.moveTo(0, h);
        for (let x = 0; x <= w; x++) c.lineTo(x, yAt(x));
        c.lineTo(w, h);
        c.closePath();
        c.fillStyle = tone;
        c.fill();
        for (let i = 0; i < w * 15; i++) {
          const x = r() * w,
            y = yAt(x) + h * 0.11 * bell(r);
          const d = 0.37 + r() ** 4 * 1.67;
          c.globalAlpha = (0.23 + r() * 0.72) * clamp(1 - abs(yAt(x) - y) / (0.13 * h));
          c.fillStyle = r() < 0.64 ? tone : '#f6f6f6';
          c.fillRect(x, y, d, d);
        }
        c.globalAlpha = 1;
      }
      return c.canvas;
    }
    return (t) => {
      const { c, w, h } = draw();
      if (!w || !h) return;
      if (w !== width || h !== height) {
        field = ridge(w, h);
        width = w;
        height = h;
      }
      c.drawImage(field, 0, 0, w, h);
      for (const side of [-1, 1])
        walker(
          c,
          0.49 * w + side * h * 0.049,
          h * 0.755,
          h * (side === 1 ? 0.228 : 0.213),
          t * 3.23 + 0.62 * side,
          true
        );
      c.fillStyle = '#f6f6f4';
      for (let i = 0; i < 480; i++) {
        c.globalAlpha = 0.29 + 0.24 * sin(t * 0.91 + i);
        c.fillRect(
          rand(i + 3) * w + sin(t * 0.36 + i) * 14,
          h * (0.71 + rand(i + 68) * 0.24) + cos(t * 0.42 + i) * 8,
          1.35,
          0.91
        );
      }
      c.globalAlpha = 1;
    };
  }
  window.walkScenes = { walker, forest, journal, meadow, pond, interlude, keepsake, dusk };
})();
