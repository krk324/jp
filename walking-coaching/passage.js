// A cedar grove measured in metres. The path, trees and motes share a camera.
(() => {
  'use strict';
  const { sin, cos, min, max, PI } = Math;
  const tau = 2 * PI;
  const sat = (x) => min(1, max(0, x));
  function smooth(a, b, x) {
    const u = sat((x - a) / (b - a));
    return u * u * (3 - 2 * u);
  }
  function random(seed) {
    return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  }
  function program(gl, vert, frag) {
    const p = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vert],
      [gl.FRAGMENT_SHADER, frag],
    ]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, '#version 300 es\nprecision highp float;\n' + source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    return p;
  }
  const quad = `
    void main(){
      vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
      gl_Position=vec4(p,0.,1.);
    }`;
  const air = `
    uniform vec2 size, focus;
    uniform vec3 camera;
    uniform vec4 season;
    uniform float clock, lens;
    float hash(vec2 p){
      vec3 q=fract(p.xyx*.1031);
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float noise(vec2 p){
      vec2 f=fract(p), b=floor(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(b),hash(b+vec2(1,0)),f.x),
        mix(hash(b+vec2(0,1)),hash(b+1.),f.x),f.y);
    }
    vec3 pine(){return mat4x3(vec3(.23,.32,.265),vec3(.135,.26,.208),vec3(.31,.24,.147),vec3(.232,.302,.35))*season;}
    vec3 mist(){return mat4x3(vec3(1.,.904,.858),vec3(.93,.98,.837),vec3(1.,.828,.576),vec3(.87,.94,1.))*season;}
    vec3 sky(vec2 p){
      float haze=exp(-length((p-vec2(.0,-.086))*vec2(3.7,3.35)));
      float core=exp(-length((p-vec2(.012,-.06))*vec2(3.6,5.5)));
      return mix(pine()*.35,pine()*1.5,haze)+mist()*(core*.76+haze*.24);
    }
  `;
  const ground =
    air +
    `
    out vec4 fragColor;
    void main(){
      vec2 uv=gl_FragCoord.xy/size;
      vec2 p=(vec2(uv.x,1.-uv.y)-focus)*vec2(size.x/size.y,1.);
      float d=camera.y*lens/max(.001,p.y);
      vec2 g=vec2(p.x*d/lens+camera.x,d+camera.z);
      float edge=abs(g.x-.57*sin(g.y*.46)-.26*cos(g.y*.81));
      float rough=noise(g*vec2(14.,28.))*.28+noise(g*5.)*.38+noise(g*.94)*.34;
      float trail=1.-smoothstep(.39,2.13,edge+rough*.87-.5);
      float glint=pow(rough,3.)*3.;
      float sun=noise(g*vec2(.73,1.32)+clock*.035);
      float shade=noise(vec2((g.y+g.x*.7)*2.,20.));
      vec3 earth=mix(pine()*.27,pine()*.72+mist()*.26,trail);
      earth*=.47+rough*.48+shade*.35+sun*.36;
      earth+=mist()*(.18+.78*trail)*glint*pow(sun,1.5);
      earth*=.27+.73*smoothstep(1.,9.,d);
      vec3 col=mix(earth,sky(p),smoothstep(4.,22.,d));
      fragColor=vec4(col,1.);
    }`;

  // One static mesh, with changing wind at the branch tips. Height fog is
  // evaluated per vertex. A depth buffer lets branches interleave as we pass.
  const trees =
    air +
    `
    layout(location=0) in vec3 world;
    layout(location=1) in vec3 brush;
    out vec3 tone;
    out vec3 bark;
    void main(){
      float leaf=step(1.5,brush.z);
      vec3 pt=world-camera;
      pt.x+=leaf*.039*sin(world.z*1.7+world.y+clock*.82)*min(world.y,1.);
      vec2 centre=(focus*2.-1.)*vec2(1.,-1.);
      vec2 v=pt.xy*lens*2.*vec2(size.y/size.x,1.);
      gl_Position=vec4(centre*pt.z+v,1.004*pt.z-.2,pt.z);
      vec2 p=pt.xy*vec2(1.,-1.)*lens/max(.02,pt.z);
      float depth=max(0.,pt.z);
      float fog=1.-exp(-.049*depth*max(.34,1.25-world.y*.09));
      fog=mix(fog,1.,smoothstep(19.,42.,depth));
      vec3 shade=pine()*(.12+.71*brush.x)+vec3(.009,.006,.013);
      vec3 foliage=season.x*vec3(.89,.71,.68)+season.y*vec3(.38,.56,.28)
        +season.z*vec3(.97,.39,.113)+season.w*vec3(.64,.75,.83);
      shade=mix(shade,foliage*(.13+.93*brush.x),leaf*.83);
      shade*=.41+.59*smoothstep(.7,10.,depth);
      tone=mix(shade,sky(p),fog);
      bark=vec3(brush.y,brush.z,world.y);
    }`;
  const grain =
    air +
    `
    in vec3 tone; in vec3 bark; out vec4 fragColor;
    void main(){
      float n=hash(gl_FragCoord.xy);
      float r=noise(vec2(bark.x*49.,bark.z*2.6));
      fragColor=vec4(tone*((bark.y<.5)?.76+.42*r:.97)+(n-.5)*.028,1.);
    }`;
  const beams =
    air +
    `
    out vec4 fragColor;
    void main(){
      vec2 uv=gl_FragCoord.xy/size;
      vec2 p=(vec2(uv.x,1.-uv.y)-focus)*vec2(size.x/size.y,1.);
      vec2 src=vec2(.226+.029*sin(.25*clock)-camera.x*.052,-.55);
      float a=(p.x-src.x)/max(.026,p.y-src.y);
      float f=noise(vec2(a*18.+camera.z*.14,clock*.084));
      float lace=noise(vec2(a*67.,clock*.17));
      float rays=(.036+.38*pow(f,3.)+.068*lace)*exp(-abs(a+.49)*3.5);
      float fog=noise(p*5.+vec2(-clock*.054,clock*.023));
      float fade=smoothstep(-.61,-.21,p.y)*(1.-smoothstep(.02,.44,p.y));
      float veil=exp(-abs(p.y+.017)*12.-abs(p.x)*4.8)*(.09+.26*fog);
      fragColor=vec4(mist()*(veil+rays*fade*(fog+.53)),1.);
    }`;

  function cedarMesh(compact) {
    const r = random(3119),
      data = [];
    function point(x, y, z, l, u, k) {
      data.push(x, y, z, l, u, k);
    }
    function stroke(x, y, z, x2, y2, z2, w, w2, l, l2, kind) {
      const theta = Math.atan2(y2 - y, x2 - x);
      const a = sin(theta),
        b = -cos(theta);
      const ox = a * w,
        oy = b * w,
        tx = a * w2,
        ty = b * w2;
      point(x - ox, y - oy, z, l, 0, kind);
      point(x + ox, y + oy, z, l2, 1, kind);
      point(x2 - tx, y2 - ty, z2, l, 0, kind);
      point(x2 - tx, y2 - ty, z2, l, 0, kind);
      point(x2 + tx, y2 + ty, z2, l2, 1, kind);
      point(x + ox, y + oy, z, l2, 1, kind);
    }
    function tuft(x, y, z, radius, n) {
      for (let j = 0; j < n; j++) {
        const a = r() * tau,
          b = r() * radius;
        const xx = x + cos(a) * b,
          yy = y + sin(a) * b * 0.63,
          zz = z + (r() - 0.5) * radius;
        const leaf = (0.014 + 0.067 * r()) * (radius + 0.3),
          lit = r() ** 3;
        point(xx - leaf, yy, zz, lit, 0, 2);
        point(xx + leaf, yy + leaf * (r() - 0.42), zz, lit * 0.73, 0, 2);
        point(xx, yy + leaf * (r() - 0.54) * 1.24, zz + 0.04, lit + 0.05, 0, 2);
      }
    }
    function bough(x, y, z, side, len, depth) {
      const j = x + side * len,
        k = y + len * (r() - 0.27),
        q = z + (r() - 0.5) * len;
      stroke(x, y, z, j, k, q, len * 0.039, len * 0.009, 0.035, 0.14, 1);
      if (depth > 0) {
        bough(j, k, q, side, len * (0.35 + r() * 0.54), depth - 1);
        bough((x + j) * 0.5, (y + k) * 0.5, (z + q) * 0.5, side, len * 0.49, depth - 1);
      } else tuft(j, k, q, 0.27 + len * 0.5, compact ? 13 : 25);
    }
    for (const sign of [-1, 1]) {
      for (let n = 0; n < (compact ? 82 : 131); n++) {
        const near = n < 20;
        const z = near ? 2 + n * 1.43 + r() * 0.6 : 3 + r() * 38;
        const x = sign * (near ? 2.05 + r() * 1.43 : 3.25 + r() * 14);
        const width = (near ? 0.14 : 0.07) + r() ** 2 * 0.42;
        const slope = (r() - 0.5) * 0.29;
        const light = 0.22 + r() * 0.45;
        const xs = (y) => x + slope * y + sin(z + y * 0.81) * 0.115;
        const radius = (y) => width * (1.39 + 1.25 * Math.exp(-y * 3) - y * 0.045);
        let prev = 0;
        for (const h of [0.22, 0.77, 2.65, 4.5, 6.1, 8.8, 13, 21]) {
          stroke(
            xs(prev),
            prev - 0.03,
            z,
            xs(h),
            h,
            z,
            radius(prev),
            radius(h),
            sign === 1 ? light : 0.03,
            sign === 1 ? 0.028 : light,
            0
          );
          prev = h;
        }
        if (z < 27) {
          for (let j = 0; j < (near ? 5 : 3); j++) {
            const y = 2.65 + r() * 6.3;
            bough(xs(y), y, z, j % 3 ? -sign : sign, 0.45 + r() * 1.41, near ? 2 : 1);
          }
        }
      }
      // Low, wind-bent leaves on the two banks.
      for (let i = 0; i < (compact ? 5400 : 9800); i++) {
        const z = 1.25 + r() * 23;
        const x = sign * (1.15 + r() ** 1.8 * 6.3) + 0.49 * sin(z * 0.46);
        const height = (r() ** 4 * 0.59 + 0.07) * min(1, (Math.abs(x) - 0.55) * 0.75);
        const l = r() ** 4;
        stroke(x, -0.02, z, x + (r() - 0.5) * 0.49, height, z + 0.03, 0.007 + r() * 0.023, 0.001, l * 0.28, l, 2);
        if (i % 20 === 0) tuft(x, height, z, 0.33, 9);
      }
    }
    return new Float32Array(data);
  }

  function woodland(node) {
    const gl = node.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'low-power' });
    if (!gl) return null;
    let geometry, count, passes;
    function prepare() {
      passes = [
        [quad, ground],
        [trees, grain],
        [quad, beams],
      ].map(([v, f]) => {
        const id = program(gl, v, f);
        const loc = {};
        for (const name of ['size', 'focus', 'camera', 'clock', 'lens', 'season'])
          loc[name] = gl.getUniformLocation(id, name);
        return { id, loc };
      });
      const data = cedarMesh(matchMedia('(max-width: 800px)').matches);
      geometry = gl.createVertexArray();
      gl.bindVertexArray(geometry);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      count = data.length / 6;
      for (const n of [0, 1]) {
        gl.enableVertexAttribArray(n);
        gl.vertexAttribPointer(n, 3, gl.FLOAT, false, 24, n * 12);
      }
      gl.bindVertexArray(null);
    }
    prepare();
    node.addEventListener('webglcontextlost', (e) => e.preventDefault());
    node.addEventListener('webglcontextrestored', prepare);
    return (w, h, x, y, camera, season, t, lens) => {
      if (gl.isContextLost()) return;
      const size = min(devicePixelRatio, 1.5, 1536 / max(w, h));
      const width = Math.round(w * size),
        height = Math.round(h * size);
      if (node.width !== width || node.height !== height) {
        node.width = width;
        node.height = height;
        gl.viewport(0, 0, width, height);
      }
      gl.clear(gl.DEPTH_BUFFER_BIT);
      for (let i = 0; i < 3; i++) {
        const { id, loc } = passes[i];
        gl.useProgram(id);
        gl.uniform2f(loc.size, width, height);
        gl.uniform2f(loc.focus, x / w, y / h);
        gl.uniform3fv(loc.camera, camera);
        gl.uniform1f(loc.clock, t);
        gl.uniform1f(loc.lens, lens);
        gl.uniform4fv(loc.season, season);
        if (i === 1) {
          gl.enable(gl.DEPTH_TEST);
          gl.bindVertexArray(geometry);
          gl.drawArrays(gl.TRIANGLES, 0, count);
          gl.bindVertexArray(null);
          gl.disable(gl.DEPTH_TEST);
        } else {
          if (i === 2) {
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE);
          }
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          gl.disable(gl.BLEND);
        }
      }
    };
  }
  const art = window.walkScenes;
  if (!art) return;
  function paper(node) {
    const ctx = node.getContext('2d');
    let width = 0,
      height = 0;
    return () => {
      const w = node.clientWidth,
        h = node.clientHeight;
      if (w !== width || h !== height) {
        const res = min(devicePixelRatio, 2, 2080 / max(w, h));
        node.width = Math.round(w * res);
        node.height = Math.round(h * res);
        ctx.setTransform(res, 0, 0, res, 0, 0);
        width = w;
        height = h;
      }
      ctx.clearRect(0, 0, w, h);
      return { c: ctx, w, h };
    };
  }
  function bloom(c, x, y, size, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, size);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + '00');
    c.fillStyle = g;
    c.fillRect(x - size, y - size, size * 2, size * 2);
  }
  function pointer(el) {
    const state = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, at: -9, px: 0, py: 0, now: 0 };
    function touch(e) {
      const rect = el.getBoundingClientRect();
      state.tx = (e.clientX - rect.left) / rect.width;
      state.ty = (e.clientY - rect.top) / rect.height;
    }
    el.addEventListener('pointermove', touch, { passive: true });
    el.addEventListener(
      'pointerdown',
      (e) => {
        if (e.target.closest('a,button')) return;
        touch(e);
        state.at = state.now;
        state.px = state.tx;
        state.py = state.ty;
      },
      { passive: true }
    );
    el.addEventListener('pointerleave', () => (state.tx = state.ty = 0.5));
    return (t, paused) => {
      state.now = t;
      state.x = paused ? 0.5 : state.x + (state.tx - state.x) * 0.088;
      state.y = paused ? 0.5 : state.y + (state.ty - state.y) * 0.088;
      if (paused) state.at = -9;
      return state;
    };
  }

  // The torus has a broken edge like dry ink, lit from behind. The radius
  // is projected from a fixed spot on the trail, rather than scaled by time.
  function halo(c, x, y, r, t, op, tint, wind) {
    if (op < 0.004) return;
    c.save();
    c.translate(x, y);
    c.rotate(-0.12 + 0.026 * sin(t * 0.32));
    c.scale(r, r);
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = op;
    const light = c.createRadialGradient(0, 0, 0.62, 0, 0, 1.35);
    light.addColorStop(0, '#fffbe100');
    light.addColorStop(0.39, tint + '0d');
    light.addColorStop(0.52, tint + '5c');
    light.addColorStop(0.63, tint + '11');
    light.addColorStop(1, '#fffbe100');
    c.fillStyle = light;
    c.fillRect(-1.36, -1.36, 2.72, 2.72);
    c.strokeStyle = tint;
    for (let i = 0; i < 24; i++) {
      const off = (i - 12) * 0.0025;
      c.globalAlpha = op * (i === 12 ? 0.84 : 0.118);
      c.lineWidth = i === 12 ? 0.0048 : 0.0019;
      c.beginPath();
      for (let j = 0; j <= 150; j++) {
        const a = j * 0.0417 + 0.41 + off * 3;
        const r =
          1 + off * (1 + cos(a * 3 + t * 0.52)) + 0.007 * sin(a * 5 + 2 * off * t) + 0.018 * wind * cos(a * 2);
        c.lineTo(r * cos(a), r * sin(a));
      }
      c.stroke();
    }
    const rng = random(318);
    c.fillStyle = tint;
    for (let i = 0; i < 1640; i++) {
      const a = rng() * tau + t * 0.041;
      const s =
        1 +
        (rng() - 0.5) * (0.064 + rng() ** 4 * 0.33) * (0.54 + 0.54 * sin(3 * a + t * 0.61)) +
        0.018 * wind * cos(a * 2);
      const size = 0.003 + rng() ** 3 * 0.013;
      c.globalAlpha = op * (0.16 + 0.72 * rng());
      c.fillRect(s * cos(a), s * sin(a), size, size);
    }
    c.restore();
  }

  const fallback = art.forest;
  art.forest = function (el) {
    const depth = el.querySelector('.depth');
    const route = el.parentElement;
    const valley = horizon();
    const ridge = paper(el.querySelector('.ridge'));
    let render;
    try {
      render = woodland(depth);
    } catch (error) {
      console.warn('Forest fallback', error);
    }
    const legacy = render ? null : fallback(el);
    const draw = paper(el.querySelector('.drift')),
      look = pointer(el);
    el.classList.toggle('spatial', !!render);
    depth.hidden = !render;
    const rng = random(538);
    const sparks = Array.from({ length: 1420 }, () => [rng() - 0.5, rng(), rng(), rng() ** 4, rng()]);
    const seasons = [0, 1, 0, 0];
    const gestures = ['#ffdccc', '#edffcf', '#ffc577', '#dcedff'];
    let lastView = -1;
    const ui = el.querySelectorAll('.hero-copy,.invitation,.forest-bar');
    let track = 0,
      initial = true,
      fall = 0,
      last = 0;
    return (t, paused) => {
      const rect = route.getBoundingClientRect();
      const w = el.clientWidth,
        h = el.clientHeight;
      if (!w || !h) return;
      const touch = look(t, paused);
      const portrait = w <= 800 && h > w;
      const raw = paused || rect.height <= h ? 0 : sat(-rect.top / (rect.height - h));
      track = initial || paused || Math.abs(raw - track) < 0.0005 ? raw : track + (raw - track) * 0.22;
      initial = false;
      const travel = smooth(0, 1, track);
      const mist = smooth(0.67, 0.97, track);
      if (mist > 0) {
        const scene = ridge();
        valley(scene.c, w, h, t, mist);
      }
      if (lastView !== track) {
        el.style.setProperty('--mist', mist);
        lastView = track;
        for (const item of ui) {
          const v = item.classList.contains('forest-bar')
            ? smooth(0.31, 0.56, track)
            : item.classList.contains('hero-copy')
              ? smooth(0.072, 0.42, track)
              : smooth(0.012, 0.265, track);
          item.style.opacity = 1 - v;
          item.style.translate = '0 ' + -v * 42 + 'px';
          item.style.visibility = v > 0.998 ? 'hidden' : '';
        }
        el.style.setProperty('--opening', 1 - smooth(0.08, 0.55, track));
      }
      // The landscape is opaque here. Stop submitting forest geometry.
      if (mist === 1) {
        last = t;
        return;
      }
      const { c } = draw();
      const fly = smooth(0.03, 0.65, track);
      const tx = touch.x - 0.5,
        ty = touch.y - 0.5;
      const lens = portrait ? 0.66 : 0.92;
      const origin = portrait ? 0.68 : 0.671;
      const x = w * (origin + (0.5 - origin) * fly);
      const y = h * ((portrait ? 0.49 : 0.54) + 0.017 * ty + 0.009 * sin(4.2 * travel) + 0.052 * fly);
      const speed = travel * 12.7;
      const cam = [
        0.45 * tx + 0.38 * sin(travel * 6.4) * sin(PI * travel),
        1.64 - 0.22 * ty + 0.018 * sin(speed * 7),
        speed,
      ];
      const target = Number(el.dataset.season);
      for (let i = 0; i < 4; i++) {
        const a = i === target ? 1 : 0;
        seasons[i] = paused ? a : seasons[i] + (a - seasons[i]) * 0.066;
      }
      const tint = gestures[target];
      if (render) render(w, h, x, y, cam, seasons, t, lens);
      else legacy(t, paused);
      const vanishing = x - (cam[0] * h * lens) / max(0.5, 12 - speed);
      const radius = (h * lens * (portrait ? 1.86 : 2.38)) / max(0.5, 12 - speed);
      const cy = y - ((2.56 - cam[1]) * h * lens) / max(0.5, 12 - speed);
      const gate = 1 - smooth(9.5, 11.45, speed);
      const stride = t * 3.1 + speed * 2.7;
      const walkers = 1 - smooth(6.7, 9.56, speed);
      // A band of silver dust lies on the ground in perspective. Particles
      // close to the camera move faster and leave a shimmering trail.
      if (render) {
        const seed = random(9425);
        c.fillStyle = tint;
        for (let i = 0; i < (portrait ? 3200 : 5400); i++) {
          const z = ((seed() * 18 + 18 - speed) % 18) + 0.6;
          const lane = (seed() - 0.5) * 2.6;
          const dx = ((sin((z + speed) * 0.46) * 0.42 + lane - cam[0]) * lens * h) / z;
          const dy = ((cam[1] + seed() * 0.06) * lens * h) / z;
          const s = min(2.8, 0.4 + (seed() ** 4 * 12) / z);
          const shine = seed();
          if (y + dy > h || x + dx < 0 || x + dx > w) continue;
          c.globalAlpha = (0.1 + 0.44 * shine) * (1 - Math.abs(lane) / 1.31) * smooth(1.4, 4, z);
          c.fillRect(x + dx, y + dy, s * 1.72, s * 0.55);
        }
        c.globalAlpha = 1;
      }
      halo(c, vanishing, cy, radius, t, gate * 0.92, tint, tx);
      if (render && walkers > 0.001) {
        const z = 8.65 + speed * 0.42;
        const k = (h * lens) / z;
        const center = x + k * (0.12 * sin(travel * 7) - cam[0]);
        const foot = y + cam[1] * k;
        c.globalAlpha = 0.55 * walkers;
        bloom(c, center, foot - 0.83 * k, k * 2.11, '#fffdecc9');
        for (const side of [-1, 1]) {
          const ax = center + side * 0.407 * k,
            ay = foot + side * 0.055 * k;
          const tall = (side < 0 ? 1.63 : 1.79) * k;
          const gait = stride + side * 0.79;
          c.save();
          c.translate(ax, ay);
          c.transform(1, 0, 0.19, -0.72, 0, 0);
          c.globalAlpha = 0.27 * walkers;
          art.walker(c, 0, 0, tall, gait, true);
          c.restore();
          c.globalAlpha = walkers;
          art.walker(c, ax, ay, tall, gait);
        }
      }
      c.globalCompositeOperation = 'lighter';
      fall =
        (fall +
          min(0.1, t - last) *
            (0.017 * seasons[0] - 0.006 * seasons[1] + 0.038 * seasons[2] + 0.062 * seasons[3])) %
        1;
      last = t;
      const age = t - touch.at;
      const gust = age < 2.6 ? sin((PI * age) / 2.6) : 0;
      for (let i = 0; i < sparks.length; i++) {
        const [a, b, d, f, s] = sparks[i];
        const z = ((d * 16 + 16 - speed) % 16) + 0.9;
        const q = (h * lens) / z;
        const drift = sin(t * 0.53 + s * tau) + seasons[2] * sin(t * 0.84 + 12 * b);

        let px = x + (a * 16 + 0.24 * drift - cam[0]) * q,
          py = y + (((b + fall + 5) % 1) * 9 - 6 + 0.16 * cos(a * 50 + t * 0.65)) * q;
        if (gestureOutside(px, py, w, h)) continue;
        const dx = px - touch.px * w,
          dy = py - touch.py * h;
        const dist = Math.hypot(dx, dy) + 0.5;
        const kick = gust ? gust * Math.exp(-((dist - age * 160) ** 2) / 8500) * 59 : 0;
        px += (dx / dist) * kick;
        py += (dy / dist) * kick;
        const r = min(4.1, 0.31 + f * (0.72 + q * 0.023));
        c.globalAlpha = (0.12 + 0.68 * s) * (0.64 + 0.35 * sin(s * 19 + 1.2 * t)) * smooth(1, 3, z);
        if (i % 11 === 0 || kick > 30) bloom(c, px, py, r * 5.2, tint + '91');
        c.fillStyle = tint;
        if (target !== 1 && r > 1.5) {
          c.beginPath();
          c.ellipse(px, py, r * (target === 3 ? 0.71 : 1.74), r * 0.71, t + a * 16, 0, tau);
          c.fill();
        } else c.fillRect(px, py, r, r);
      }
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
      if (gust) {
        c.strokeStyle = tint + '62';
        c.lineWidth = 0.75;
        c.globalAlpha = gust;
        c.beginPath();
        c.arc(touch.px * w, touch.py * h, age * 160, 0, tau);
        c.stroke();
        c.globalAlpha = 1;
      }
    };
  };
  function gestureOutside(x, y, w, h) {
    return x < -16 || x > w + 16 || y < -16 || y > h + 16;
  }
  // Five ridges in diluted ink, cached at display resolution between resizes.
  function slopes(w, h) {
    const field = document.createElement('canvas');
    const s = min(2, devicePixelRatio, 1880 / max(w, h));
    field.width = Math.round(w * s);
    field.height = Math.round(h * s);
    const c = field.getContext('2d');
    c.scale(s, s);
    const rand = random(1210);
    const peaks = ['#bac9bf', '#879e92', '#4d705f', '#26463b', '#10271d'];
    for (let n = 0; n < 5; n++) {
      const height = (x) => {
        const u = x / w - 0.5;
        const j = u * (2.04 + n * 0.31);
        // Keep the fine relief proportional to the horizontal field of view.
        const relief =
          min(h, w * 0.73) *
          (0.051 * sin(j * 3 + 4 * n) +
            0.023 * cos(7 * j + n) +
            0.009 * sin(j * 16) +
            0.003 * sin(44 * j) +
            0.002 * cos(94 * j));
        const slope = 0.119 + 0.075 * cos(n * 4.4) + 0.077 * sin(n * 6.98 + u * 3);
        return h * (0.476 + n * 0.068 - Math.abs(u) * slope + u * 0.104 * cos(2.6 * n)) + relief;
      };
      const wash = c.createLinearGradient(0, h * (0.358 + n * 0.055), 0, h * (0.593 + n * 0.076));
      wash.addColorStop(0, peaks[n]);
      wash.addColorStop(1, '#f8f7f4');
      c.fillStyle = wash;
      c.beginPath();
      c.moveTo(0, h);
      for (let x = 0; x <= w; x += 1) c.lineTo(x, height(x));
      c.lineTo(w, h);
      c.fill();
      c.fillStyle = wash;
      const scale = min(w, h);
      for (let i = 0; i < w * 6; i++) {
        const x = rand() * w,
          y = height(x);
        const k = scale * (0.001 + rand() ** 4 * (0.006 + n * 0.0023)) * (1 + 0.42 * sin(x * 0.16 + n));
        c.globalAlpha = 0.16 + 0.61 * rand();
        c.fillRect(x, y - k, 0.42 + rand(), k + 1);
        for (let j = 0; j < 4; j++) {
          const d = rand();
          c.fillRect(x + (rand() - 0.5) * k * d * 0.86, y - k + k * d, 0.65 + rand() * 1.1, 1 + rand() * 1.7);
        }
      }
      c.globalAlpha = 1;
    }
    return field;
  }
  function horizon() {
    let sheet, width, height;
    return (c, w, h, t, p) => {
      if (!sheet || w !== width || h !== height) {
        sheet = slopes(w, h);
        width = w;
        height = h;
      }
      c.save();
      c.fillStyle = '#f8f7f4';
      c.fillRect(0, 0, w, h);
      const u = min(h, w * 0.9),
        x = w * 0.5,
        y = h * 0.33;
      bloom(c, x, y, 0.34 * u, '#f6e3be69');
      const light = c.createLinearGradient(0, y - 0.12 * u, 0, y + 0.12 * u);
      light.addColorStop(0, '#b5b6a0');
      light.addColorStop(1, '#f6f1da');
      c.fillStyle = light;
      c.beginPath();
      c.arc(x, y, u * 0.113, 0, tau);
      c.fill();
      c.strokeStyle = '#a8af996c';
      c.lineWidth = 0.84;
      c.beginPath();
      c.arc(x, y, u * (0.124 + 0.004 * sin(t * 0.7)), t * 0.057, t * 0.057 + 5.52);
      c.stroke();
      c.drawImage(sheet, 0, (1 - p) * 0.11 * h, w, h);
      for (let j = 0; j < 22; j++) {
        const v = (j * 0.732 + t * 0.011) % 1;
        const cx = (v * 1.64 - 0.32) * w;
        c.save();
        c.translate(cx, (0.46 + 0.4 * ((j * 0.49) % 1)) * h);
        c.scale(1, 0.084);
        bloom(c, 0, 0, 0.38 * w, '#faf9f657');
        c.restore();
      }
      c.fillStyle = '#f8f7f4';
      const fade = c.createLinearGradient(0, h * 0.62, 0, h * 0.99);
      fade.addColorStop(0, '#f8f7f400');
      fade.addColorStop(1, '#f8f7f4');
      c.fillStyle = fade;
      c.fillRect(0, h * 0.6, w, h * 0.4);
      const r = random(218);
      for (let i = 0; i < 2100; i++) {
        const v = r(),
          dx = sin(v * 7) * u * 0.086 + (r() - 0.5) * u * (v * 0.46 + 0.06);
        c.fillStyle = '#132a22';
        c.globalAlpha = (0.19 + 0.58 * r()) * (1 - v);
        c.fillRect(x + dx, h * (0.79 + 0.205 * v) + r() * 3, 1 + r() ** 2 * 2, 0.85);
      }
      c.globalAlpha = 1;
      const a = u * 0.108;
      for (const side of [-1, 1]) {
        art.walker(
          c,
          x + side * a * 0.215,
          h * 0.793 + side * 0.023 * a,
          a * (1 + 0.037 * side),
          3.21 * t + side * 0.79,
          true
        );
      }
      c.strokeStyle = '#2e443a';
      c.lineWidth = max(0.8, u * 0.0017);
      for (let j = 0; j < 7; j++) {
        const phase = t * 0.046 + j * 0.04;
        const px = (0.24 + (phase % 1.5) - 0.09) * w;
        const py = (0.24 + 0.024 * sin(j * 23 + t * 0.81) + 0.035 * cos(j)) * h;
        const span = u * (0.006 + 0.004 * sin(j * 14)),
          rise = span * sin(5.2 * t + 1.3 * j);
        c.globalAlpha = 0.8 * sin(PI * ((phase % 1.5) / 1.5));
        c.beginPath();
        c.moveTo(px - span, py - rise);
        c.quadraticCurveTo(px - span * 0.37, py - rise, px, py);
        c.quadraticCurveTo(px + span * 0.37, py - rise, px + span, py - rise);
        c.stroke();
      }
      c.restore();
    };
  }
  // A three-hour morning arc echoes the landscape revealed at the forest gate.
  art.morning = function (node) {
    const draw = paper(node);
    const section = node.closest('section');
    let plate, width, height;
    return (t, paused) => {
      const { c, w, h } = draw();
      if (!w || !h) return;
      if (!plate || w !== width || h !== height) {
        plate = slopes(w, h);
        width = w;
        height = h;
      }
      const rect = section.getBoundingClientRect();
      const p = paused ? 0.76 : smooth(innerHeight * 0.77, -rect.height * 0.38, rect.top);
      const x = (u) => w * (0.08 + u * 0.84),
        y = (u) => h * (0.625 - 0.485 * sin(u * 1.38));
      c.save();
      c.strokeStyle = '#425d4c60';
      c.lineWidth = 0.8;
      c.beginPath();
      for (let i = 0; i <= 100; i++) c.lineTo(x(i / 100), y(i / 100));
      c.stroke();
      for (let j = 0; j <= 12; j++) {
        const u = j / 12;
        c.fillStyle = j % 4 ? '#40564855' : '#405648bc';
        c.beginPath();
        c.arc(x(u), y(u), j % 4 ? 0.9 : 1.9, 0, tau);
        c.fill();
      }
      bloom(c, x(p), y(p), 0.38 * h, '#f4daaa8c');
      c.fillStyle = '#c7a97c';
      c.beginPath();
      c.arc(x(p), y(p), h * (0.081 + 0.006 * cos(t)), 0, tau);
      c.fill();
      c.drawImage(plate, 0, 0, w, h);
      c.globalCompositeOperation = 'destination-in';
      const fade = c.createLinearGradient(0, h * 0.51, 0, h * 0.94);
      fade.addColorStop(0, 'white');
      fade.addColorStop(1, '#ffffff00');
      c.fillStyle = fade;
      c.fillRect(0, 0, w, h);
      const edge = c.createLinearGradient(0, 0, w, 0);
      edge.addColorStop(0, '#ffffff00');
      edge.addColorStop(0.11, 'white');
      edge.addColorStop(0.89, 'white');
      edge.addColorStop(1, '#ffffff00');
      c.fillStyle = edge;
      c.fillRect(0, 0, w, h);
      c.restore();
    };
  };

  art.trail = function (node) {
    const draw = paper(node);
    const rand = random(93);
    const points = Array.from({ length: 2800 }, () => [rand(), rand() - 0.5, rand(), rand()]);
    return (t, paused) => {
      const bounds = node.closest('section').getBoundingClientRect();
      const progress = paused ? 0.92 : smooth(innerHeight * 0.93, -bounds.height * 0.43, bounds.top);
      const { c, w, h } = draw();
      const spot = (v) => w * (0.48 + 0.24 * sin(v * 7.7 + 0.36) * (0.35 + v * 0.65));
      c.fillStyle = '#204639';
      for (const [v, k, m, a] of points) {
        const f = v * 0.94 + 0.02;
        const y = h * (1 - f);
        const x = spot(f) + k * (0.044 + 0.35 * (1 - f)) * w * m;
        c.globalAlpha = (0.14 + 0.55 * a) * sin(PI * f) * (0.13 + 0.87 * smooth(f - 0.09, f + 0.025, progress));
        c.fillRect(x + 2.6 * sin(5 * m + t), y + 4 * sin(m * 26 + t * 0.62), m * 2.7 + 0.36, m + 0.43);
      }
      const v = 0.09 + progress * 0.7;
      c.globalAlpha = 1;
      for (const side of [-1, 1]) {
        const height = h * (0.29 - 0.135 * v);
        art.walker(
          c,
          spot(v) + side * height * 0.21,
          h * (1 - v) + side * 3,
          height,
          t * 3 + side + progress * 10,
          true
        );
      }
    };
  };

  // A single moon over five paths. Mist and mountains are painted once per
  // size. Only the moon, wind, glints on the water and letter grains move.
  art.constellation = function (node) {
    const section = node.parentElement;
    const draw = paper(node);
    const look = pointer(section);
    const stars = random(731);
    const motes = Array.from({ length: 215 }, () => [stars(), stars(), stars() ** 3, tau * stars()]);
    const water = Array.from({ length: 1150 }, () => [stars(), stars() - stars(), stars(), tau * stars()]);
    const moon = Array.from({ length: 6200 }, () => {
      const a = stars() * tau;
      const r = stars() ** 0.52;
      const x = cos(a) * r,
        y = sin(a) * r;
      const k = stars();
      return [x, y, Math.sqrt(1 - r * r), k, stars() ** 3, cos(k * 21), sin(k * 21)];
    });
    const anchor = [...section.querySelectorAll('.moon-space')];
    const page = section.querySelector('.reading');
    const heading = section.querySelector('h3');
    const ink = section.querySelector('.ink');
    const brush = ink.getContext('2d');
    let hills, width, height, marks;
    let hover = -1,
      chosen = -1,
      open = 0,
      light = 0.55;
    let grains = [],
      started = -10,
      pulse = -10,
      updated = false;
    const buttons = [...section.querySelectorAll('.list button')];
    for (const [i, button] of buttons.entries()) {
      button.addEventListener('pointerenter', () => (hover = i));
      button.addEventListener('pointerleave', () => (hover = -1));
      button.addEventListener('focus', () => (hover = i));
      button.addEventListener('blur', () => (hover = -1));
    }
    section.addEventListener('inquiry', () => {
      updated = true;
      started = performance.now();
    });

    function landscape(w, h) {
      const r = random(312);
      const layer = document.createElement('canvas');
      layer.width = Math.round(w * min(devicePixelRatio, 1.5));
      layer.height = Math.round(h * min(devicePixelRatio, 1.5));
      const c = layer.getContext('2d');
      c.scale(layer.width / w, layer.height / h);
      // Distant ink washes, then broken cedar silhouettes on the near shores.
      const shore = 0.817 * h;
      const gap = w > 800 ? 0.26 : 0.67;
      for (let j = 0; j < 6; j++) {
        const depth = j / 5;
        const color = ['#728779', '#506e60', '#3d594f', '#28453e', '#132d28', '#081b18'][j];
        const ridge = (x) => {
          const u = x / w;
          const k = Math.abs(u - gap);
          const folds =
            0.044 * sin(12 * u + j * 1.5) +
            0.027 * sin(21 * u + j) +
            0.009 * cos(59 * u + j * 41) +
            0.004 * cos(144 * u + j * 3) +
            0.0027 * sin(u * 387);
          return (
            shore - h * max(0, (0.14 - depth * 0.19 + k * 0.36 + folds) * (0.33 + 0.67 * smooth(0, 0.28, k)))
          );
        };
        const wash = c.createLinearGradient(0, shore - h * 0.23, 0, shore + 10);
        wash.addColorStop(0, color);
        wash.addColorStop(1, j < 4 ? '#91ac96' : color);
        c.fillStyle = wash;
        c.globalAlpha = 0.3 + 0.7 * depth;
        c.beginPath();
        c.moveTo(0, shore);
        for (let x = 0; x <= w; x++) c.lineTo(x, ridge(x) - r() * 2);
        c.lineTo(w, shore);
        c.fill();
        c.fillStyle = color;
        for (let i = 0; i < w * 1.2; i++) {
          const x = r() * w,
            y = ridge(x);
          const tall = (1 + 33 * depth ** 5 * r() ** 3) * min(1, (shore - y) / 36);
          c.globalAlpha = r() * (0.28 + 0.72 * depth);
          c.fillRect(x, y - tall, 1, tall + 1);
          if (tall > 5) {
            for (let k = 0; k < 9; k++) {
              const d = r();
              const b = d * tall * 0.14;
              c.fillRect(x - b * r(), y - tall * (1 - d), b * 1.2, 1.8);
            }
          }
        }
      }
      c.globalAlpha = 1;
      const fade = c.createLinearGradient(0, shore, 0, h);
      fade.addColorStop(0, '#416556');
      fade.addColorStop(0.16, '#203f37');
      fade.addColorStop(1, '#071412');
      c.fillStyle = fade;
      c.fillRect(0, shore, w, h - shore);
      for (let i = 0; i < w * 4; i++) {
        c.fillStyle = i % 2 ? '#aec2ae' : '#081412';
        c.globalAlpha = r() * 0.11;
        c.fillRect(w * r(), shore + (h - shore) * r() ** 1.6, 1 + 45 * r(), r() + 0.4);
      }
      // Thin the wash behind the list, leaving the valley in moonlight.
      const veil = c.createLinearGradient(0, 0, w, 0);
      veil.addColorStop(0, '#ffffffbf');
      veil.addColorStop(0.29, '#ffffffff');
      veil.addColorStop(0.57, '#ffffff33');
      veil.addColorStop(1, '#ffffff6b');
      c.globalAlpha = w <= 800 ? 0.34 : 0.85;
      c.globalCompositeOperation = 'destination-in';
      c.fillStyle = veil;
      c.fillRect(0, 0, w, h);
      return layer;
    }

    // Sample real glyphs once per question. Text remains selectable HTML.
    function scatter() {
      const style = getComputedStyle(heading);
      const w = ink.clientWidth,
        h = ink.clientHeight;
      const size = parseFloat(style.fontSize),
        line = parseFloat(style.lineHeight);
      const lines = [...heading.children].map((el) => ({
        text: el.textContent,
        top: el.offsetTop,
        height: el.offsetHeight,
        lag: parseFloat(getComputedStyle(el).animationDelay) - 0.96,
      }));
      const stamp = document.createElement('canvas');
      stamp.width = w;
      stamp.height = Math.ceil(line);
      const ctx = stamp.getContext('2d', { willReadFrequently: true });
      ctx.font = size + 'px ' + style.fontFamily;
      ctx.letterSpacing = style.letterSpacing;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const r = random(87);
      grains = [];
      const scale = min(2, devicePixelRatio);
      ink.width = Math.round(scale * w);
      ink.height = Math.round(scale * h);
      brush.setTransform(scale, 0, 0, scale, 0, 0);
      for (const { text, top, height, lag } of lines) {
        ctx.clearRect(0, 0, w, line);
        ctx.fillText(text, w / 2, line / 2);
        const pixels = ctx.getImageData(0, 0, w, stamp.height).data;
        const count = min(w, Math.ceil(ctx.measureText(text).width + 4));
        if (height < line * 1.5) {
          for (let v = 0; v < line; v++) {
            for (let x = Math.floor((w - count) / 2); x < (w + count) / 2; x++) {
              if (pixels[4 * (v * w + x) + 3] > 32 && r() < min(0.94, 19 / size)) {
                grains.push([x, v + top + 36, r(), r() - 0.5, lag]);
              }
            }
          }
        }
      }
    }
    function lettering(age) {
      brush.clearRect(0, 0, ink.width, ink.height);
      if (age > 2.75) {
        grains = [];
        return;
      }
      brush.fillStyle = '#ffe8af';
      for (const [x, y, k, s, lag] of grains) {
        const p = age - lag - k * 0.22;
        if (p < 0 || p > 1.67) continue;
        const free = 1 - smooth(0, 1.06, p);
        const d = 0.66 + k * 1.23;
        brush.globalAlpha = smooth(0.08, 0.66, p) * (1 - smooth(0.87, 1.67, p)) * (0.44 + 0.53 * k);
        brush.fillRect(
          x + free * (s * 162 + 55 * sin(5 * p + 7 * k)),
          y - free * (52 + 67 * s) + 21 * s * sin(p * 6) * free,
          d,
          d
        );
      }
    }
    // The moon is anchored to the negative space left by the type.
    function position(el) {
      let x = el.offsetWidth / 2,
        y = el.offsetHeight / 2;
      const size = min(el.offsetHeight * 0.335, el.offsetWidth * 0.355, 144);
      while (el && el !== section) {
        x += el.offsetLeft;
        y += el.offsetTop;
        el = el.offsetParent;
      }
      return { x, y, size };
    }
    const placement = new ResizeObserver(() => {
      marks = null;
    });
    for (const el of [section, ...anchor, page]) placement.observe(el);
    return (t, paused) => {
      const { c, w, h } = draw();
      if (!w || !h) return;
      const small = w <= 800;
      const choice = Number(section.dataset.choice ?? -1);
      const reading = choice >= 0;
      const deep = page.classList.contains('deepening');
      const focus = reading ? choice : hover;
      const phase = deep && reading ? 1 : focus < 0 ? 0.79 : 0.32 + focus * 0.17;
      const target = reading ? 1 : 0;
      if (updated || choice !== chosen) {
        pulse = paused ? -10 : t;
        if (reading && !paused && page.classList.contains('unfolding')) {
          scatter();
        } else {
          grains = [];
          brush.clearRect(0, 0, ink.width, ink.height);
        }
        chosen = choice;
        updated = false;
        marks = null;
      }
      if (grains.length && (paused || !page.classList.contains('unfolding'))) {
        brush.clearRect(0, 0, ink.width, ink.height);
        grains = [];
      }
      if (w !== width || h !== height) {
        width = w;
        height = h;
        hills = landscape(w, h);
        marks = null;
      }
      if (!marks) marks = anchor.map(position);
      const [a, b] = marks;
      open = paused ? target : open + (target - open) * 0.115;
      light = paused ? phase : light + (phase - light) * 0.072;
      const progress = smooth(0, 1, open);
      const hand = look(t, paused);
      const elapsed = paused ? 10 : t - pulse;
      const swell = 1 + 0.026 * sin(t * 0.89) + 0.15 * sin(PI * sat(elapsed / 1.24));
      const radius = (a.size + (b.size - a.size) * progress) * swell;
      const x = a.x + (b.x - a.x) * progress + radius * (hand.x - 0.5) * 0.17;
      const shore = h * 0.817;
      const horizon = small ? a.y : min(a.y, shore - a.size * 0.91);
      const y = horizon + (b.y - horizon) * progress + radius * (hand.y - 0.5) * 0.14;
      c.save();
      c.globalAlpha = 0.95 - 0.55 * progress;
      c.drawImage(hills, 0, 0, w, h);
      c.globalAlpha = 1;
      bloom(c, x, y, radius * 3.9, '#a0b89637');
      bloom(c, x, y, radius * 1.83, '#ffeab832');
      c.fillStyle = '#eaf2d7';
      for (const [u, v, k, f] of motes) {
        const dx = u * w + (hand.x - 0.5) * k * 38 + 14 * sin(t * 0.27 + f);
        const dy = v * h + (hand.y - 0.5) * k * 19 + 18 * cos(t * 0.2 + f);
        const size = 0.45 + 1.58 * k;
        c.globalAlpha = (0.1 + 0.88 * k) * (0.62 + 0.38 * sin(f + t));
        c.fillRect(dx, dy, size, size);
      }
      // Project a moving terminator onto the particles of a hemisphere.
      const azimuth = (1 - light) * PI;
      const sunX = sin(azimuth),
        sunZ = cos(azimuth);
      c.save();
      c.translate(x, y);
      c.rotate(-0.33);
      c.fillStyle = '#ffedbe';
      c.globalAlpha = 0.06;
      c.beginPath();
      c.arc(0, 0, radius, 0, tau);
      c.fill();
      const dot = min(1.85, radius / 54);
      const toss = sin(PI * sat(elapsed / 1.48));
      const spin = cos(t * 0.3),
        roll = sin(t * 0.3);
      const skip = radius < 60 ? 2 : 1;
      for (let i = 0; i < moon.length; i += skip) {
        const [u, v, z, k, f, dx, dy] = moon[i];
        const lit = smooth(-0.14, 0.15, u * sunX + z * sunZ);
        const cloud = 0.69 + 0.18 * sin(13 * u + 9 * v + t * 0.21) + 0.1 * sin(42 * v - 22 * u);
        const spread = f * (0.09 + toss * 1.95 + 0.055 * sin(t + k * 6));
        const d = (0.35 + 1.16 * k) * dot + 0.33;
        c.globalAlpha = (0.05 + 0.94 * lit) * cloud * (0.28 + 0.72 * k);
        c.fillRect(
          (u + spread * (dx * spin - dy * roll)) * radius,
          (v + spread * (dy * spin + dx * roll)) * radius,
          d,
          d
        );
      }
      c.restore();
      halo(c, x, y, radius * 1.03, t, 0.6, '#f9e7b7', 0.4);
      c.globalAlpha = small ? 0.27 : 1 - progress * 0.65;
      bloom(c, x, shore, radius * 1.6, '#d0d9ad38');
      c.fillStyle = '#f7e9be';
      for (const [p, u, k, f] of water) {
        const v = p * p;
        const ripple = sin(v * 47 - t * 2.3 + f);
        const dx = u * radius * (0.36 + 2.4 * v) + ripple * (3 + v * 20);
        const dy = v * h * 0.183 + sin(f + t * 0.73) * 1.6;
        c.globalAlpha =
          (0.15 + 0.83 * k) *
          (0.55 + 0.45 * ripple) *
          (1 - v) *
          (1 - Math.abs(u)) *
          (small ? 0.25 : 0.88) *
          (1 - 0.82 * progress);
        c.fillRect(x + dx, shore + dy, 1 + 10 * k * (0.25 + v), 0.51 + 0.66 * k);
      }
      const age = t - hand.at;
      if (!paused && age < 2.8) {
        c.strokeStyle = '#e5e2ba';
        c.lineWidth = 0.8;
        for (let i = 0; i < 3; i++) {
          const p = sat((age - 0.18 * i) / 2.38);
          c.globalAlpha = 0.53 * (1 - p);
          c.beginPath();
          c.ellipse(hand.px * w, hand.py * h, 185 * p, 73 * p, 0, 0, tau);
          c.stroke();
        }
      }
      c.restore();
      if (grains.length) lettering((performance.now() - started) / 1000);
    };
  };

  art.echo = function (node) {
    const draw = paper(node);
    const entries = [...node.parentElement.querySelectorAll('.step')];
    let which = 0;
    return (t, paused) => {
      const target = max(
        0,
        entries.findIndex((e) => e.classList.contains('active'))
      );
      which = paused ? target : which + 0.08 * (target - which);
      const { c, w, h } = draw(),
        k = min(h, w);
      c.save();
      c.lineWidth = 0.64;
      c.strokeStyle = '#345c47';
      for (const side of [-1, 1]) {
        for (let j = 0; j < 85; j++) {
          const q = j / 84;
          c.globalAlpha = 0.19 * sin(q * PI);
          c.beginPath();
          for (let i = 0; i <= 112; i++) {
            const u = i / 112;
            const envelope = sin(u * PI);
            const phase = which * 1.8 + q * 3.5 + t * 0.25;
            const wave = 0.15 * sin(9 * u + phase) + 0.05 * cos(u * 17 - q * 6 + phase);
            const x = side * (q * 0.32 + 0.12 + wave * envelope - 0.233);
            c.lineTo((side < 0 ? 0 : w) - x * k * 0.77, u * h);
          }
          c.stroke();
        }
      }
      c.restore();
    };
  };

  // The lake shares the selected season. Reflect the ridgeline at the waterline,
  // then displace it with travelling waves from the last five touches.
  const reflection = `
    uniform vec2 size, hand;
    uniform float clock, listening, season, horizon;
    uniform vec3 drops[5];
    out vec4 fragColor;
    float hash(vec2 p) {
      vec3 p3=fract(p.xyx*.1031);
      p3+=dot(p3,p3.yzx+33.33);
      return fract((p3.x+p3.y)*p3.z);
    }
    float noise(vec2 p){
      vec2 b=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(b),hash(b+vec2(1,0)),f.x),
          mix(hash(b+vec2(0,1)),hash(b+1.),f.x),f.y);
    }
    void main(){
      vec2 uv=gl_FragCoord.xy/size;
      uv.y=1.-uv.y;
      vec2 aspect=vec2(size.x/size.y,1.);
      vec2 p=(uv-vec2(.695+hand.x*.044,horizon+hand.y*.02))*aspect;
      float waves=0.;
      for(int i=0;i<5;i++){
        vec3 q=drops[i];
        if(q.z<0.)continue;
        vec2 d=(uv-q.xy)*aspect;
        float r=length(d*vec2(1.,1.94));
        float front=r-.21*q.z;
        waves+=sin(front*155.)*exp(-abs(front)*16.-q.z*.64)*smoothstep(0.,.15,q.z);
      }
      float y=abs(p.y)+.015;
      float n=noise(vec2(p.x*10.,log(y)*32.-clock*.54));
      float b=noise(vec2(49.*p.x+2.*n,log(y)*110.+clock*.67));
      vec2 v=p;
      float water=smoothstep(-.01,.015,p.y);
      v.y=-abs(v.y);
      v.x+=water*((n-.5)*.24+(b-.5)*.19+waves*.38)*y;
      v.y+=water*(n-.44)*.12*y+waves*.018;
      float moon=length(v-vec2(0.,-.145));
      float radius=.079+.004*sin(clock*.76)+listening*.016;
      vec3 moonlight=mix(vec3(.905,.98,.85),vec3(1.,.801,.602),max(0.,1.-abs(2.-season)));
      float mist=noise(v*4.+vec2(.059*clock,0.))*.58+noise(v*11.-clock*.021)*.22+.18;
      vec3 fog=mix(vec3(.038,.078,.068),vec3(.256,.396,.319),mist);
      vec3 col=fog*exp(-length(v)*1.83);
      col+=moonlight*.33*exp(-moon*5.7);
      col+=moonlight*(1.-smoothstep(radius-.002,radius+.002,moon))*.75;
      for(int j=0;j<4;j++){
        float k=float(j);
        float d=noise(vec2(v.x*(5.+k*2.)+k*19.,k))*.109;
        d+=noise(vec2(v.x*32.,k*8.))*.021+noise(vec2(129.*v.x,k))*.012;
        float edge=-abs(v.x)*(.42+k*.07)-d+.056+.03*k;
        col=mix(col,vec3(.016,.06,.054)*(2.12-.38*k),smoothstep(edge-.005,edge+.002,v.y));
      }
      col*=1.-water*.33;
      col+=water*moonlight*(pow(b,8.)+.68*pow(n,9.))*exp(-abs(p.x)*4.);
      col+=moonlight*(.21*waves+.53*abs(waves))*max(.15,b);
      fragColor=vec4(col,1.);
    }`;
  function pondGPU(node) {
    const gl = node.getContext('webgl2', {
      antialias: false,
      alpha: false,
      depth: false,
      powerPreference: 'low-power',
    });
    if (!gl) return null;
    let u;
    function init() {
      const id = program(gl, quad, reflection);
      gl.useProgram(id);
      u = Object.fromEntries(
        ['size', 'hand', 'clock', 'listening', 'season', 'horizon', 'drops[0]'].map((k) => [
          k,
          gl.getUniformLocation(id, k),
        ])
      );
    }
    init();
    node.addEventListener('webglcontextlost', (e) => e.preventDefault());
    node.addEventListener('webglcontextrestored', init);
    const data = new Float32Array(15);
    return (w, h, t, hand, breath, drops, season, y) => {
      if (gl.isContextLost()) return;
      const s = min(devicePixelRatio, 1.45, 1480 / max(w, h));
      const width = Math.round(s * w),
        height = Math.round(s * h);
      if (node.width !== width || node.height !== height) {
        node.width = width;
        node.height = height;
        gl.viewport(0, 0, width, height);
      }
      for (let i = 0; i < 5; i++) {
        const d = drops[i];
        data[i * 3] = d?.x || 0;
        data[i * 3 + 1] = d?.y || 0;
        data[i * 3 + 2] = d ? t - d.at : -1;
      }
      gl.uniform3fv(u['drops[0]'], data);
      gl.uniform2f(u.size, width, height);
      gl.uniform1f(u.clock, t);
      gl.uniform2f(u.hand, hand.x - 0.5, hand.y - 0.5);
      gl.uniform1f(u.horizon, y);
      gl.uniform1f(u.season, season);
      gl.uniform1f(u.listening, breath);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }

  const stillWater = art.pond;
  art.pond = function (node) {
    const section = node.closest('.stillness');
    const lake = section.querySelector('.lake');
    const listen = section.querySelector('.quiet');
    const hero = document.querySelector('.hero');
    const look = pointer(section);
    // Defer the second context until the lake enters the viewport.
    let render, legacy;
    const draw = paper(node);
    let active = false,
      start = 0,
      ts = -1,
      previous = -5;
    const drops = [];
    const r = random(424);
    const lights = Array.from({ length: 1340 }, () => [r(), r(), r(), r()]);
    return (t, paused) => {
      if (!render && !legacy) {
        try {
          render = pondGPU(lake);
        } catch (error) {
          console.warn('Water fallback', error);
        }
        if (!render) {
          lake.hidden = true;
          legacy = stillWater(node);
        }
      }
      if (legacy) return legacy(t, paused);
      const { c, w, h } = draw();
      if (!w || !h) return;
      const hand = look(t, paused);
      const small = w <= 800;
      const y = small ? 0.635 : 0.485;
      const left = 0.695 + 0.044 * (hand.x - 0.5);
      const listening = listen.getAttribute('aria-pressed') === 'true';
      if (active !== listening) {
        active = listening;
        start = performance.now();
        if (active) previous = -5;
      }
      const elapsed = (performance.now() - start) * 0.001;
      const breath = active && !paused ? sin(PI * sat(elapsed / 10)) : 0;
      if (!paused && hand.at > ts) {
        ts = hand.at;
        drops.unshift({ x: hand.px, y: hand.py, at: t });
      }
      if (!paused && t - previous > (active ? 2.35 : 5.1)) {
        previous = t;
        drops.unshift({ x: left + 0.081 * sin(t * 3), y: y + 0.15 + 0.056 * sin(t * 2.6), at: t });
      }
      if (paused) drops.length = 0;
      while (drops.length && (drops.length > 5 || t - drops[drops.length - 1].at > 5.5)) drops.pop();
      render(w, h, t, hand, breath, drops, Number(hero.dataset.season), y);
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.fillStyle = '#d7e9d1';
      for (const [a, b, s, f] of lights) {
        const lane = (a - 0.5) * h * (0.19 + b * 0.72),
          yy = y * h + b * b * h * 0.44;
        const v = 0.5 + 0.5 * sin(t * 0.84 + f * 8 + lane * 0.012 + b * 22);
        c.globalAlpha = 0.73 * v ** 2 * (1 - b ** 2) * s;
        c.fillRect(w * left + lane + sin(t + s * 21) * s * 7, yy + 3 * sin(t + f * 18), s * 3, 0.95);
      }
      c.restore();
      if (breath > 0)
        halo(c, w * left, h * (y - 0.145), h * (0.091 + 0.051 * breath), t, 0.68 * breath, '#fff5d9', 0);
    };
  };
})();
