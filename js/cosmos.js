// The ring, the traveller, their reflection and the ground share one space.
// Units are radii of the brushstroke, +y points down, +z towards the eye.
(() => {
  'use strict';
  const root = document.documentElement;
  const hero = document.querySelector('.hero');
  if (!hero || !window.IntersectionObserver) return;
  const tau = Math.PI * 2;
  const {sin, cos, sqrt, exp, abs, pow, min, max} = Math;
  const clamp = n => max(0, min(1, n));

  // Seeded once, so the dots return to the same place on resize and on rewind.
  function makeField(budget, garden) {
    const data = new Float32Array(budget * 8);
    let state = 1873;
    const random = () => ((state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296);
    const bell = () => random() + random() + random() - 1.5;
    for (let i = 0; i < budget; i++) {
      const u = random(), v = random(), w = random();
      let x = 0, y = 0, z = 0, a = 1, type = 0;
      const kind = i % 100;
      if (garden) {
        // Positions for the two interludes are calculated on the GPU.
        x = random(); y = random(); z = random();
      } else if (kind < 50) {
        // Each of the bristles follows a different, slightly broken path.
        const t = random(), brush = random(), twist = Math.floor(brush * 38);
        const angle = -.57 + 5.97 * t + .029 * bell();
        const pressure = .5 + .5 * cos(angle - 2.59);
        const width = .024 + .16 * pressure + .038 * sin(4 * angle + .4);
        const end = pow(t, 8) + pow(1 - t, 8);
        const dry = pow(random(), 6);
        const braid = sin(twist * 3.7 + 3 * angle + sin(angle * 5 + twist));
        const r = .99 + .034 * sin(3 * angle) + .018 * cos(5 * angle)
          + width * (.55 * braid + .22 * sin(twist + angle * 8) + bell() * (.09 + 2.5 * dry))
          + .125 * end * sin(twist * 5);
        x = r * cos(angle);
        y = r * sin(angle) * .973;
        z = .13 * sin(2 * angle) + width * (cos(twist * 3.7 + angle * 3) + bell() * .42);
        a = (.7 + .7 * pressure) * (.31 + .69 * (1 - dry)) * (1 - .77 * end);
        // Leave a breath of space for the standing figure.
        if (y > .4) a *= 1 - .98 * exp(-x * x * 13);
      } else if (kind < 57) {
        // A standing figure defined by clouds sampled around the head,
        // shoulders, sleeves and legs. The outside layer drifts off like ash.
        type = 1;
        const theta = random() * tau;
        const h = random();
        const side = random() < .5 ? -1 : 1;
        const part = random();
        const rim = .65 + .35 * random();
        let r;
        if (part < .15) {
          r = .037 * sqrt(1 - (2 * h - 1) ** 2);
          x = 0; y = .41 + .102 * h; z = .01;
        } else if (part < .6) {
          r = h < .13 ? .025 + .059 * clamp((h - .035) / .095)
            : .083 - .02 * sin((h - .13) * 4.5) + .008 * h;
          r *= 1 + .044 * cos(theta * 8 + h);
          x = 0; y = .5 + .332 * h; z = 0;
        } else if (part < .76) {
          r = .018 * (1 - h * .33);
          x = side * (.072 + .022 * sin(h * 2.4));
          y = .548 + .255 * h; z = 0;
        } else {
          r = .034 - .013 * h;
          x = side * (.034 + .012 * h);
          y = .81 + .305 * h; z = side * (.035 * h);
        }
        x += r * sin(theta) * rim;
        z += r * cos(theta) * rim * .79;
        const loose = pow(random(), 6);
        x += .006 * bell() + loose * (.13 * bell() + .08);
        y += .006 * bell() + loose * .1 * bell();
        z += .06 + loose * .1 * bell();
        a = (.28 + .6 * pow(abs(sin(theta)), 5) + .14 * sin(20 * y + theta)) * (1 - .66 * loose);
        if (v < .18) {
          type = 2; y = 1.14 + (1.14 - y) * .65; x += .04 * bell(); a *= .46;
        }
      } else if (kind < 76) {
        // A field of raked, receding waves, clustered into crests.
        type = 3;
        const line = Math.floor(random() * 164);
        x = (random() - .5) * 10;
        z = (line / 164 - .62) * 5.2 + .012 * bell();
        y = 1.14 + .006 * bell();
        a = .26 + .86 * pow(random(), 4) + .45 * cos(line * 2.15) ** 12;
      } else if (kind < 87) {
        // Silver threads are distributed by distance along the waterline.
        type = 6;
        const thread = Math.floor(random() * 38);
        x = (random() - .5)*7.8;
        y = thread / 38;
        z = .015 * bell();
        a = .54 + .71*random();
      } else if (kind < 94) {
        type = 4;
        x = (random() - .5) * 8;
        y = (random() - .5) * 5;
        z = random() * 4 - 2.2;
        a = .04 + .7 * pow(random(), 6);
      } else {
        // A long, loose tail leaving the unfinished stroke.
        type = 5;
        const strand = random(), d = random() * 2.1;
        x = .51 + d;
        y = -.65 - .36*d - .22*sin(d*3.7 + strand * 2) + .05 * bell() + .3 * d * bell();
        z = .36 * bell();
        a = .1 + .56 * (1 - d / 2.1);
      }
      const n = i * 8;
      data[n] = x; data[n+1] = y; data[n+2] = z; data[n+3] = a;
      data[n+4] = u; data[n+5] = v; data[n+6] = w; data[n+7] = type;
    }
    return data;
  }

  // Sample the same local photograph that will take over from the points.
  // A low-discrepancy sequence keeps every prefix useful on smaller screens.
  function portraitPoints(photo, count) {
    const n = 400, tile = document.createElement('canvas');
    tile.width = tile.height = n;
    const ctx = tile.getContext('2d');
    ctx.drawImage(photo, 0, 0, n, n);
    const pixels = ctx.getImageData(0, 0, n, n).data;
    const tone = new Float32Array(n*n);
    const subject = new Float32Array(n*n);
    for (let i=0; i<tone.length; i++) {
      const r = pixels[4*i], g = pixels[4*i+1], b = pixels[4*i+2];
      const luma = .213*r + .715*g + .072*b;
      tone[i] = (216-luma)/195;
      // Warm skin and dark ink both stand out against the neutral backdrop.
      subject[i] = clamp(max((163-luma)/52, (r-b-13)/25));
    }
    const points = new Float32Array(count*4);
    let state = 7193;
    const random = () => ((state = (Math.imul(1664525,state)+1013904223) >>> 0) / 4294967296);
    for (let i=0, k=1; i<count; k++) {
      if (k > count*10) return null;
      const x = (k*.754877666 + random()*.002) % 1;
      const y = (k*.569840291 + random()*.002) % 1;
      const r = (x-.5)**2 + (y-.5)**2;
      if (r > .25) continue;
      const j = Math.floor(x*n) + Math.floor(y*n)*n;
      const body = subject[j];
      // Leave a little residual stardust in the paper around the silhouette.
      if (random() > .046 + .954*body) continue;
      const local = j > 5*n && j < n*n-5*n && x>.013 && x<.987 ?
        (tone[j-5]+tone[j+5]+tone[j-5*n]+tone[j+5*n])*.25 : tone[j];
      const contour = max(0,body - subject[j+3]);
      const ink = clamp(tone[j] + 1.65*(tone[j]-local) + .50*contour);
      points[4*i] = x-.5;
      points[4*i+1] = y-.5;
      points[4*i+2] = body > .1 ? .10 + .9*ink : .22;
      points[4*i+3] = body;
      i++;
    }
    return points;
  }

  const common = `#version 300 es
    precision highp float;
    layout(location=0) in vec4 source;
    layout(location=1) in vec4 seed;
    uniform vec2 frame, origin;
    uniform float unit, scale, time, passage, verse;
    uniform vec3 cursor, tap;
    float touch = 1.;
    out float intensity, hue, soft, gold;
    const float tau = 6.2831853;
    mat2 rot(float a) {
      float c=cos(a), s=sin(a);
      return mat2(c,s,-s,c);
    }
    float sq(float a) { return a*a; }
    // A physical perspective projection followed by interaction in screen space.
    void emitPoint(vec2 pos, float size, float alpha, float blur) {
      vec2 d = pos - cursor.xy;
      float reach = exp(-dot(d,d)*6.6)*cursor.z*touch;
      pos += reach * (vec2(-d.y,d.x)*.78 + d*.32);
      vec2 hit = pos - tap.xy;
      float dist = length(hit);
      float pulse = exp(-sq((dist - tap.z * 1.32)*6.)) * (1.-smoothstep(.0,2.25,tap.z))*touch;
      pos += hit / max(.001,dist) * pulse * .21;
      vec2 uv = origin + pos * unit / frame;
      gl_Position = vec4((uv-.5) * vec2(2.,-2.),0.,1.);
      gl_PointSize = clamp(scale * size * (1. + .62 * pulse + .36 * reach),1.,30.);
      intensity = alpha * (1. + 1.5 * pulse + 1.26 * reach);
      soft = blur;
      hue = seed.y;
      gold = 0.;
    }
  `;

  const sky = common + `
    layout(location=2) in vec4 portrait;
    // Pixel centre, diameter and scroll progress of the photographic plate.
    uniform vec4 plate;
    uniform float spacing;

    void develop(vec2 field, float size, float light, float mist) {
      float f = plate.w;
      vec2 xy = portrait.xy;
      float ink = portrait.z, body = portrait.w;
      float phase = tau*seed.z;
      // The outline settles before the midtones. A few grains stay airborne.
      float delay = .137*seed.y + .047*xy.y + .044*(1.-ink);
      float settle = smoothstep(.325+delay,.558+delay,f);
      float drift = 1.-smoothstep(.63,.90,f);
      float spread = (1.-body)*(.032+.25*seed.y*seed.y) + .002*seed.x;
      vec2 grain = vec2(sin(phase+time*.47),cos(phase+time*.38));
      xy += grain*spread*drift;
      vec2 dest = (plate.xy + xy*plate.z - origin*frame)/unit;
      // Bow in depth as the stars curl out of the receding water.
      vec2 path = field-dest;
      float bend = 4.*settle*(1.-settle);
      vec2 pos = dest + rot(bend*(.46+.39*seed.x)) * path*(1.-settle);
      pos += bend*.26*vec2(cos(phase+xy.y*4.),sin(phase+time*.21));
      float dotSize = spacing*(.69+.72*seed.x+.08*ink);
      float shade = (.16+ink*.94)*(.58+.56*seed.z);
      shade *= mix(.68,1.,body);
      float solid = smoothstep(.12,1.,settle);
      size = mix(size, dotSize/scale,solid);
      light = mix(light,shade,solid);
      touch = 1.-smoothstep(.43,.71,f);
      emitPoint(pos,size,light,mist*(1.-solid));
      hue = mix(hue,.5,settle);
    }

    void main() {
      if (plate.w >= .77) {
        develop(vec2(0.),1.,1.,0.);
        return;
      }
      float t = time, f = passage;
      float yaw = smoothstep(.0,.62,f);
      float open = smoothstep(.17,.72,f);
      float dust = smoothstep(.36,.94,f);
      float turn = seed.z * tau, wave = .5 + .5 * cos(t * (.52 + seed.x) + turn * 6.);
      float start = 1.-smoothstep(.0,2.65,t + .76 * seed.x);
      vec3 p = source.xyz;
      float light = source.w;
      float grain = pow(seed.x, 7.);
      float size = .87 + seed.y*.9 + 1.32*grain;
      float type = seed.w;
      float mist = 0.;
      if (type > 5.5) {
        float strand = p.y;
        float shore = smoothstep(.11,1.34,abs(p.x));
        float current = sin(p.x*2.47 + t*.28 + strand*2.5);
        float curl = sin(p.x*3.45 - t*.23 + strand*1.5);
        float ridge = .21*current + .108*curl;
        p.z += (strand-.5)*.59;
        p.y = 1.146 + .013*cos(27.*abs(p.x)-t) + shore*(ridge - .096 + .12*strand);
        light *= (.55+.46*current*current)*(.53+1.36*pow(seed.x,5.));
        size *= 1.06;
      } else if (type < .5 || type > 4.5) {
        float a = atan(p.y,p.x);
        float bristle = sin(p.z*9. + a*5. - t*.45);
        p.xy *= 1. + .022*bristle + .016*sin(2.*a+ t*.62);
        p.xy = rot(.048*sin(2.*a - t*.35) + .095*sin(t*.31+seed.y*3.) + .21*start) * p.xy;
        p.z += .058*cos(4.*a + t*.42);
        light *= .56 + .76*sq(cos(a*2. - t*.47 + p.z*4.));
        // On arrival the ring is painted in one breath, wet tip first.
        float along = type > 4.5 ? 1. : mod(a + .61 + tau, tau)/6.05;
        float brush = smoothstep(.12,3.35,t)*1.12;
        float tip = exp(-sq((brush - along)*21.))*(1.-smoothstep(3.1,3.7,t));
        light *= smoothstep(along - .012, along + .045, brush);
        light += tip*1.15*source.w;
        p += tip*.21*(seed.xyz - .5);
        // Then it breathes, about six times a minute.
        p.xy *= 1. + .011*sin(t*.63);
        if (verse > .5) light += light*1.7*pow(.5+.5*cos(a-verse*2.094),7.);
        float blow = .1*start + open * (.45 + seed.x * .74);
        p += blow * vec3(seed.xy-.5, seed.z-.5);
        p.xy = rot(open*(.52 + .24*sin(turn))) * p.xy;
        p.xz = rot(-.68*yaw + cursor.x*.06) * p.xz;
        // Very sparse larger points form a faint penumbra around the stroke.
        if (seed.y < .043) {
          size = 9. + grain * 15.;
          light *= .067;
          mist = 1.;
        }
      } else if (type < 2.5) {
        float release = smoothstep(.19,.68,f + .11*seed.x);
        float spread = .16*start + release;
        p.xy += .006*vec2(sin(14.*p.y + t + turn), cos(turn+t));
        p.xy += spread*vec2(.95*seed.x + .43*sin(turn+4.*p.y), -1.5*seed.y);
        p.z += .42*spread*cos(turn);
        if (type > 1.5) p.x += .025*sin(120.*p.y+t*2.);
        size *= .86;
        light *= 1.64;
      } else if (type < 3.5) {
        float r = length(p.xz);
        float shore = smoothstep(.15,2.32,abs(p.x));
        float ridge = sin(2.5*p.x + 3.8*p.z + t*.26) + .7*sin(5.8*p.x - p.z*3.1 - t*.31);
        float billow = sin(p.x*9. + p.z*7. - .63*t + ridge);
        p.y += shore * (.135*ridge + .041*billow - .1) + .012*cos(28.*r - t*2.1);
        p.y += .005*billow;
        light *= (.35 + .65*sq(cos(30.*r-t*.64)) + .55*shore)*smoothstep(-3.2,-1.,p.z);
        light *= 1.-smoothstep(1.18,2.1,p.z);
        size *= 1.25;
        light *= 1.67;
      } else {
        p.xy += .07*vec2(sin(.23*t+turn), cos(.39*t + 3.*turn));
        p.z += .06*sin(.39*t+turn);
        size *= 1.29;
        if(seed.y < .07) { size *= 5.; light *= .12; mist = 1.; }
      }
      // Approach, orbit and pass through the ring. Every point ends up
      // on the same rolling surface, including the traveller and the stars.
      p.xz = rot(.19*sin(3.14*yaw) - .037*cursor.x)*p.xz;
      p.y -= yaw*.62;
      p.z += open*2.52;
      float zoom = 3. / max(.42, 3. - p.z);
      vec2 pos = p.xy*zoom;
      float fade = 1.-smoothstep(1.88,2.64,p.z);
      float field = smoothstep(.47,.87,f + seed.z*.13);
      // Keep the vanishing point open during the closest pass.
      float flight = sin(3.14159*smoothstep(.23,.87,f));
      float sweep = .8*flight*(1.-field);
      pos = rot(sweep*.45)*pos;
      pos *= 1. + sweep*exp(-dot(pos,pos)*.56);
      float x = (seed.x-.5)*max(5.4, 1.42*frame.x/unit);
      float depth = floor(seed.y * 77.)/77.;
      float crest = sin(x*2.3 + depth*6. + t*.32) + .52 * sin(3.2*x - depth*6. + t*.21);
      float y = (depth-.52)*1.95 + crest*(.25+.37*depth) + .009*seed.z;
      pos = mix(pos, vec2(x, y + .42 - .79*dust), field);
      light = mix(light*fade, .3 + .44*sq(crest) + .57*seed.z, field);
      pos.y += .75*sin(pos.x*2.1 + t*.4 + seed.z*1.1)*flight*field*(1.-field);
      light *= 1. - .34*flight;
      size = mix(size*clamp(zoom,.55,2.42),.96 + depth*1.42 + .74*seed.z,field);
      light *= .39 + .59*wave + grain*.66;
      light *= mix(.8,1.,1.-start);
      // The light he goes looking for is already in his chest.
      bool ember = type == 1. && abs(source.x) < .017 && source.y > .57 && source.y < .625 && source.z > .06;
      if (ember) { light = (1.5 + .5*sin(t*.63))*(1.-open)*(1.-start); size *= 1.5; }
      float upright = step(.55,origin.y);
      vec2 screen = origin + pos*unit/frame;
      float typeMask = mix(smoothstep(.14,.49,screen.x),smoothstep(.29,.51,screen.y),upright);
      light *= mix(.18+.82*typeMask,1.,yaw);
      light *= .38+.62*smoothstep(.05,.16,screen.y);
      // A tap releases an echo below the figure, even in empty space.
      if (type == 6. && tap.z < 2.75 && f < .34) {
        float age = max(.0,tap.z-.26);
        float r = 1.86*(1.-exp(-1.25*age));
        float echo = abs(length(vec2(pos.x-tap.x, (pos.y-1.14)*3.5))-r);
        light *= 1. + 5.*exp(-sq(echo*12.))*(1.-smoothstep(.0,2.4,age));
      }
      if (plate.w > .30) develop(pos, size, light, mist*(1.-field));
      else emitPoint(pos,size,light,mist*(1.-field));
      if (ember) gold = 1.-smoothstep(.17,.4,f);
    }
  `;

  const ink = common + `
    layout(location=3) in vec4 before;
    layout(location=4) in vec4 after;
    uniform int scene;
    // stage = turn of the previous page, turn of this page, transition, progress.
    uniform vec4 stage, axisA, axisB;
    uniform vec3 hipA, hipB;

    // The ways ink can move. The parts are listed in js/scenes.js.
    vec4 live(vec4 d, vec4 axis, vec3 hip, float turn, out float light) {
      float t = time, s = stage.w - .5;
      light = d.w < 0. ? 1. : 0.;
      float code = abs(d.w), part = floor(code*.25), w = code - part*4.;
      float phase = tau*seed.z, breath = sin(t*.63);
      vec3 q = d.xyz, c = vec3(axis.xy,0.);
      bool own = false;
      if (part == 0.) {
        q.xy += .0035*vec2(sin(t*.9+phase),cos(t*.7+phase));
      } else if (part < 4.) {
        // The traveller. Two legs, one pace, a coat that follows.
        float pace = t*hip.z;
        if (part > 1.) q.xy = hip.xy + rot((part < 2.5 ? .47 : -.47)*sin(pace))*(q.xy-hip.xy);
        else q.x += .005*sin(t*.8 + q.y*4.);
        q.y -= .013*abs(cos(pace))*step(.01,hip.z);
      } else if (part == 4.) {
        q.x += .017*sin(q.y*52. - t*1.5) + .006*sin(q.y*140. + t*2.1);
        w *= .7 + .5*sin(q.y*70. - t*1.1 + q.x*4.);
      } else if (part == 5.) {
        float h = fract(seed.x + t*.047);
        q = vec3(d.x + h*(.075*sin(h*6.5 - t*.45) + .16*(seed.y-.5) + .05), d.y - h*d.z, .1*(seed.z-.5));
        w *= sin(3.14159*h)*(1.2 - .6*h);
      } else if (part == 6.) {
        q.x = mod(q.x + t*.034*(.45+seed.x) + 1.35, 2.7) - 1.35;
        q.y += .035*sin(q.x*3.4 + t*.28 + seed.y*3.);
        w *= 1.-smoothstep(.62,1.32,abs(q.x));
      } else if (part == 7. || part == 13.) {
        q -= c;
        float a = t*axis.w + s*1.2;
        if (axis.z > .5) q.xy = rot(a)*q.xy;
        else q.xz = rot(a)*q.xz;
        if (part == 13.) w *= .26 + .74*smoothstep(-.12,.2,sign(d.z)*cos(a));
        else if (axis.z < .5) w *= .66 + .5*smoothstep(-.4,.4,q.z);
        q.yz = rot(axis.z)*q.yz;
        q += c;
        own = true;
        if (part == 13.) {
          // Value is only an agreement. It lets go from one side to the other.
          float k = clamp(turn*1.62 - .4*(q.x+.7)/1.4 - .2*seed.x,0.,1.);
          float heap = q.x*.86 + .5*(seed.y-.5);
          q.x = mix(q.x,heap,k) + .06*sin(phase + t)*k*(1.-k);
          q.y = mix(q.y, .91 - .24*exp(-heap*heap*5.)*seed.z*seed.z, k*k);
          q.z *= 1.-k;
          light *= 1.-smoothstep(.0,.75,k);
          w = mix(w,.55,k);
        }
      } else if (part == 8.) {
        float r = length(q.xy-c.xy);
        q.xy = c.xy + (q.xy-c.xy)*(1. + .042*sin(t*.63 - r*5.));
        w *= .72 + .5*sin(t*.63 - r*5. + 1.);
      } else if (part == 10.) {
        q.xy += vec2(-.2,.13)*fract(t*.55);
        w *= 1.-smoothstep(.62,1.16,length(q.xy*vec2(.92,1.)));
      } else if (part == 11.) {
        q.y -= .02*max(0.,sin(t*1.9 + floor(q.x*4.9)*2.3 + floor(q.y*6.)));
      } else if (part == 12.) {
        // Out from the root, at the reader's pace.
        float order = length((q.xy-c.xy)*vec2(.8,1.))*.56;
        float grown = .2 + .98*smoothstep(.2,.5,stage.w);
        float k = smoothstep(order-.02,order+.15,grown);
        q.xy = c.xy + (q.xy-c.xy)*(.72+.28*k);
        q.x += .016*sin(t*.7 + q.y*2.6 + q.z*4.)*(c.y-q.y);
        w *= k;
      } else if (part == 15.) {
        float h = fract(seed.x + t*.62);
        q.y += h*h*d.z*1.35; q.z = 0.;
      } else if (part == 16.) {
        q.x += (q.y+1.2)*.075*sin(t*.72 - floor((d.x+1.17)/.26)*.55);
      } else if (part == 17.) {
        // What is left when nothing is.
        float k = smoothstep(.25,1.,turn);
        q.xy = c.xy + rot((1.-k)*-.7)*(q.xy-c.xy)*(1.24-.24*k + .012*breath);
        w *= .05 + .95*k;
      } else if (part == 18.) {
        float k = clamp(turn*1.75 - .4*seed.x - .34*(.6-q.y),0.,1.);
        q.xy = c.xy + (q.xy-c.xy)*(1.+.013*breath);
        q.x += k*(.55*(seed.y-.5) + .13*sin(q.y*7. + t*.6));
        q.y -= k*k*(.42+.9*seed.z);
        w *= (1.-k)*(1.-k*.4);
      } else if (part == 19.) {
        // Two cracks, then the echo off the lake.
        float age = fract(t/5.6)*5.6 - .25*step(.55,seed.x);
        float r = d.y*(1.-exp(-2.7*max(age,0.)));
        q = vec3(c.xy + r*vec2(cos(d.x),.8*sin(d.x)) + .06*(seed.yz-.5)*(.2+r), -.1);
        w *= step(0.,age)*exp(-2.6*max(age,0.));
      } else if (part == 21.) {
        q.xy = c.xy + (q.xy-c.xy)*(1.+.02*breath);
        w *= 1.+.18*breath;
      } else if (part == 22.) {
        // The larger the wish, the taller the shadow.
        q.xy = vec2(.05,.98) + (q.xy-vec2(.05,.98))*(.8 + .3*smoothstep(.22,.62,stage.w));
        q.x += (.98-q.y)*.045*sin(t*.5 + q.y*.8);
        q.xy += .008*vec2(sin(t+phase),cos(t*.8+phase));
      } else if (part == 23.) {
        float x = abs(q.x);
        float speech = .3 + .7*sq(sin(t*.83 + d.z*13.));
        q.y += speech*exp(-x*.7)*(.075*sin(x*17. - t*2.7 + d.z*20.) + .045*sin(x*31. - t*3.6));
        q.y += d.z*x*1.5;
      }
      if (!own) q.xz = rot(s*.3 + cursor.z*.07*cursor.x)*q.xz;
      return vec4(q.xy*3.5/(3.5-q.z), .86+.3*q.z, w);
    }

    void main() {
      float u = source.x, v = source.y, w = source.z;
      float t = time, p = passage - .5;
      float fuzz = seed.x + seed.y + seed.z - 1.5;
      float angle = tau * v;
      float alpha = .26 + .82 * seed.z;
      float size = 1.05 + .92 * seed.y + 1.32 * pow(w,10.);
      float shine = 0.;
      vec2 point;
      if (scene == 7) {
        // The same surface as the prologue, seen edge on. Two bands
        // winding in opposite directions leave an unbroken pool of ink.
        float x = (u-.5)*6.;
        float layer = w < .58 ? 1. : -1.;
        float band = floor(v*68.)/68.;
        float phase = x * 1.96 + layer * (1.11 + t * .22 + 3.3*p);
        float y = cos(phase + band*2.95) * .34 + .19*sin(x*3.36 - t*.31 + v*2.9);
        float fold = sin(phase*.61 + 4.*band + .33*t);
        float space = 1.-smoothstep(.0,1.1,abs(x));
        y += .95*(band-.5) + .19*fold;
        y *= .48 + .55*abs(sin(phase*.73));
        y += layer * (.66 + .33*space + 1.1*p);
        point = vec2(x,y+.022*fuzz);
        if (frame.x < frame.y) point.y *= 1.73;
        alpha *= (.48+.85*sq(fold))*smoothstep(.35,.87,length(point));
        size *= 1.22;
      } else if (scene == 8) {
        // Wisps rising from the edge of the photographic emulsion.
        float r = .79 + .37*u*u+.049*sin(angle*4.+t*.18+u*4.)+.13*fuzz;
        point = vec2(cos(angle),sin(angle))*r;
        alpha *= (1.-u)*.66;
        size *= 1.16;
      } else if (scene <= 3 || scene >= 9) {
        float k = 1., la = 0., lb;
        vec4 art = live(after,axisB,hipB,stage.y,lb);
        if (stage.z < 1.) {
          // The page is redrawn the way a brush would, from one side to the other.
          k = smoothstep(.0,1.,clamp(stage.z*1.56 - .3*(art.x+1.3)/2.6 - .26*seed.x,.0,1.));
          vec4 old = live(before,axisA,hipA,stage.x,la);
          float lift = sin(k*3.141593);
          art = mix(old,art,k);
          art.xy += lift*(.17*vec2(sin(art.y*4.3+seed.y*2.+t),cos(art.x*3.7+seed.y*3.-t)) + .34*(seed.xy-.5));
          art.w *= 1.-.3*lift;
        }
        shine = mix(la,lb,k);
        point = art.xy;
        point *= 1.+.1*(stage.w-.5);
        alpha = art.w*art.z*(.93+.12*sin(seed.x*40.+t*1.3))*mix(1.,.82+.3*sin(t*.63+seed.y),shine);
        size *= 1.06*(1.+.25*art.z-.2);
      } else if (scene == 4) {
        // Success, whole and shining. Then the middle gives way, and what
        // is left in the hand is an outline and a thread of sand.
        float P = passage;
        float hole = 1.27*smoothstep(.31,.5,P);
        float leave = smoothstep(.62,.95,P);
        vec2 dir = vec2(cos(angle),sin(angle));
        if (w < .035) {
          float h = fract(seed.x*7. + t*(.08+.07*seed.z));
          point = vec2((seed.y-.5)*(.2+.34*h) + .02*sin(h*7.+t+seed.z*6.), 1. + h*h*1.15);
          alpha *= .8*smoothstep(.33,.43,P)*(1.-h)*(1.-leave);
          shine = .55*(1.-h);
        } else if (w < .34) {
          float press = .5-.5*cos(angle+.7);
          float r = 1. + (.006+.026*press)*fuzz + .005*sin(angle*3.+t*.4);
          float gone = clamp(leave*1.7 - .5*seed.x - .35*(.5+.5*dir.x),0.,1.);
          point = dir*r + gone*vec2(.9*seed.y+.2, -.5*seed.x + .2*sin(angle*3.));
          alpha *= (.55 + .5*sq(sin(angle*.5+.6)))*(1.-gone);
          shine = step(seed.y,.72)*(1.-.75*smoothstep(.36,.56,P));
        } else {
          float r = sqrt(u);
          float fall = max(0.,hole - r + .05*(seed.x-.5));
          fall *= step(.001,hole);
          float swirl = .5+.5*sin(r*26. - angle*2. + 1.3*sin(angle*3.) - t*.3);
          point = dir*r;
          point.x += fall*.3*(seed.x-.5);
          point.y += fall*fall*3.6 + fall*.25*seed.y;
          alpha *= (1.1+.9*swirl)*(1.-smoothstep(.02,.34,fall));
          size *= 1.32;
          shine = step(seed.y,.93);
        }
        size *= 1.12;
      } else if (scene == 5) {
        // Dry garden. Raked ellipses pass around two rough stone islands.
        float side = u < .52 ? -1. : 1.;
        bool narrow = frame.x < frame.y * 1.18;
        vec2 stone = narrow ? vec2(1.07*side, -1.45*side) : vec2(1.57*side, .39*side);
        float rake = .31*p + .044*sin(t*.29);
        float r = floor(w*32.)*.065 + .39 + .015*fuzz;
        if (v < .16) {
          vec3 rock = vec3(cos(tau*v/.16)*sqrt(w), -sqrt(1.-w), sin(tau*v/.16)*sqrt(w));
          rock.y *= 1. + .21*sin(5.*rock.x + side) + .09*sin(6.*rock.z);
          point = stone + vec2(.35*rock.x, .21*rock.z + (.28 + side*.065)*rock.y);
          point += vec2(.013*fuzz,.016*(seed.x-.5));
          alpha *= .41 + 1.08*smoothstep(-.5,.84,rock.x - rock.z);
          size *= 1.25;
        } else {
          float a = tau*(v-.16)/.84;
          point = stone + vec2(cos(a),(.52+.14*p)*sin(a))*r;
          point.y += .024*sin(4.*a + t*.4 + 3.*p) + .012*sin(7.*a+r*3.);
          alpha *= (.74+.71*sq(cos(r*5.-.7*t)))*(1.-smoothstep(.72,2.5,r));
        }
        point = rot(rake)*point*(1. + .38*p);
        alpha *= narrow ? smoothstep(.68,1.18,length(point*vec2(1.,.76))) : smoothstep(.5,1.08,abs(point.x));
      } else {
        // One stroke, drawn as the page arrives. It ends where it began.
        float a = -.58 + 5.78*u;
        float front = 1.1*smoothstep(.12,.47,passage);
        float tip = exp(-sq((front-u)*24.))*(1.-smoothstep(.4,.47,passage));
        float pressure = .5-.5*cos(a+.52);
        float r = 1.02 + .016*cos(3.*a+t*.32) + (.04 + .23*pressure)*fuzz*(.3+v);
        point = vec2(cos(a),sin(a))*r;
        point += tip*.3*(seed.xy-.5);
        alpha *= (.49+.55*pressure)*(1.-smoothstep(.82,1.,u));
        alpha *= smoothstep(u-.01,u+.035,front)*(1.-.45*smoothstep(.5,.62,passage)) + tip*.4;
      }
      vec2 uv = point * unit / frame;
      alpha *= 1.-smoothstep(.36,.5,abs(uv.y));
      if (scene == 7) {
        vec2 area = frame.x < frame.y ? vec2(.34,.156) : vec2(.21,.19);
        alpha *= smoothstep(.62,1.19,length(uv / area));
      }
      if (scene < 4 || scene >= 8) alpha *= 1.-smoothstep(.38,.5,abs(uv.x));
      emitPoint(point, size, alpha, .0);
      gold = shine;
    }
  `;

  const fragment = `#version 300 es
    precision highp float;
    in float intensity, hue, soft, gold;
    uniform vec4 warm;
    out vec4 color;
    void main() {
      vec2 d = gl_PointCoord*2.-1.;
      float r = dot(d,d);
      float core = exp(-3.8*r) + .17*(1.-smoothstep(.05,1.,r));
      vec3 tint = mix(vec3(.85,.92,1.), vec3(1.,.94,.82), hue);
      // Ink is neutral. Only the light keeps a colour, and it never pools.
      tint = mix(tint,vec3(.94),warm.w);
      tint = mix(tint,warm.rgb,gold);
      float a = intensity * mix(core,exp(-4.*r),soft);
      // Ink adds up. Light is laid over it like gold leaf, so it stays gold.
      float leaf = gold*min(1.,a*1.25);
      color = vec4(tint * mix(a,min(1.,a*1.25),gold),leaf);
    }
  `;

  function compile(gl, vertex) {
    const program = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
      console.warn('Particle field unavailable', gl.getProgramInfoLog(program));
      gl.deleteProgram(program);
      return null;
    }
    const uniforms = {};
    for (const name of ['scene','frame','origin','unit','scale','time','passage','verse','cursor','tap','stage','axisA','axisB','hipA','hipB','plate','spacing','warm']) {
      uniforms[name] = gl.getUniformLocation(program,name);
    }
    return { program, uniforms };
  }

  // An offscreen plate receives the smaller chapter drawings. Reusing one
  // context across all the plates avoids exhausting mobile WebGL contexts.
  function renderer(canvas, isInk, budget) {
    const gl = canvas.getContext('webgl2', { alpha:false, antialias:false, depth:false, powerPreference:'low-power' });
    if (!gl) return;
    const shaders = compile(gl,isInk ? ink : sky);
    if (!shaders) return;
    const {program, uniforms: u} = shaders;
    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,makeField(budget,isInk),gl.STATIC_DRAW);
    for (let n=0; n<2; n++) {
      gl.enableVertexAttribArray(n);
      gl.vertexAttribPointer(n,4,gl.FLOAT,false,32,16*n);
    }
    let loaded = false;
    // Each page of the story is a cloud of its own. Two are bound at a time,
    // and every grain knows where it stands in both.
    const clouds = new Map();
    function bind(slot, page) {
      let buffer = clouds.get(page.name);
      if (buffer) gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      else {
        clouds.set(page.name,buffer = gl.createBuffer());
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
        gl.bufferData(gl.ARRAY_BUFFER,page.data,gl.STATIC_DRAW);
      }
      gl.enableVertexAttribArray(slot);
      gl.vertexAttribPointer(slot,4,gl.FLOAT,false,0,0);
    }
    return (view, now, passage, focus) => {
      const {width, height, pose, scene, pointer, tap, ctx} = view;
      if (gl.isContextLost() || view.plate?.[3] >= .99) return;
      if (canvas.width < width || canvas.height < height || !isInk) {
        if (canvas.width !== width) canvas.width = isInk ? max(canvas.width,width) : width;
        if (canvas.height !== height) canvas.height = isInk ? max(canvas.height,height) : height;
      }
      gl.viewport(0,0,width,height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (scene) {
        gl.uniform1i(u.scene,scene);
        gl.uniform4f(u.stage,view.oldTurn,view.turn,view.blend,view.progress);
        const night = scene === 7 || scene >= 9;
        // On paper the canvas is a negative, so its light is stored as blue.
        gl.uniform4f(u.warm,night ? 1 : .19,night ? .78 : .41,night ? .42 : .83,1);
        if (view.names) {
          const old = cloud(view,view.from), page = cloud(view,view.leaf);
          bind(3,old); bind(4,page);
          gl.uniform4fv(u.axisA,old.axis); gl.uniform4fv(u.axisB,page.axis);
          gl.uniform3fv(u.hipA,old.hip); gl.uniform3fv(u.hipB,page.hip);
        } else {
          gl.disableVertexAttribArray(3); gl.disableVertexAttribArray(4);
        }
      }
      gl.uniform2f(u.frame,width,height);
      gl.uniform2f(u.origin,pose[0],pose[1]);
      gl.uniform1f(u.unit,pose[2]);
      gl.uniform1f(u.scale,pose[3]);
      gl.uniform1f(u.time,now);
      gl.uniform1f(u.passage,passage);
      if (!scene) {
        gl.uniform4f(u.warm,1,.74,.36,0);
        if (portrait && !loaded) {
          gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
          gl.bufferData(gl.ARRAY_BUFFER,portrait,gl.STATIC_DRAW);
          gl.enableVertexAttribArray(2);
          gl.vertexAttribPointer(2,4,gl.FLOAT,false,0,0);
          loaded = true;
        }
        gl.uniform1f(u.verse,focus);
        if (view.plate) {
          gl.uniform4fv(u.plate,view.plate);
          gl.uniform1f(u.spacing,view.plate[2]*1.22/sqrt(view.count));
        } else gl.uniform4f(u.plate,0,0,0,0);
      }
      gl.uniform3fv(u.cursor,pointer);
      gl.uniform3f(u.tap,tap[0],tap[1],now-tap[2]);
      gl.drawArrays(gl.POINTS,0,view.count);
      if (ctx) {
        if (view.canvas.width !== width) view.canvas.width = width;
        if (view.canvas.height !== height) view.canvas.height = height;
        ctx.drawImage(canvas,0,canvas.height-height,width,height,0,0,width,height);
      }
      if (!view.canvas.classList.contains('ready')) view.canvas.classList.add('ready');
    };
  }

  // A phone never needs the finest grain, so do not make it.
  const grains = min(screen.width,screen.height) < 600 ? 15000 : 46000;
  // Zones open on the numeral of the chapter, so their pages are offset by one.
  const cloud = (view, leaf) =>
    kuScenes.build(view.names[max(0,min(view.names.length-1,leaf + view.lead))],grains,photo);

  const views = new Map();
  const plate = document.createElement('canvas');
  const compact = matchMedia('(max-aspect-ratio: 9/10), (max-width: 719px) and (orientation: portrait)');
  const small = matchMedia('(max-width: 760px)');
  const budget = 112000;
  let drawSky, drawInk, frame = 0, verse = 0;
  // Paint the pages of a chapter while nothing else is happening, just ahead
  // of the reader, so that no page has to be made in the middle of a scroll.
  const idle = window.requestIdleCallback || (work => setTimeout(work,60));
  function prepare(view) {
    const queue = view.names.map((_,i) => i-view.lead);
    const next = () => {
      if (!queue.length) return;
      cloud(view,queue.shift());
      idle(next);
    };
    idle(next);
  }
  const ahead = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      ahead.unobserve(entry.target);
      prepare(views.get(entry.target));
    }
  },{rootMargin:'160% 0px'});
  const enabled = () => root.dataset.motion === 'on';
  const canTrack = 'ViewTimeline' in window && window.CSS?.px &&
    CSS.supports('(animation-timeline: view()) and (animation-range: exit 0% exit 100%)');
  const cover = hero.closest('.overture');
  let travel = 0;
  if (!canTrack) {
    const track = document.createElement('div');
    track.className = 'travel-track';
    track.setAttribute('aria-hidden','true');
    cover.prepend(track);
    cover.classList.add('tracked');
    new IntersectionObserver(entries => {
      const edge = entries[entries.length-1];
      travel = 1 - edge.intersectionRatio;
      cover.classList.toggle('departed',travel > .21);
      cover.classList.toggle('arrived',travel > .51);
    }, {threshold:Array.from({length:161},(_,i) => i/160)}).observe(track);
  }

  const photo = document.querySelector('.portrait img');
  const profile = photo?.closest('.prelude');
  let portrait, registered = false;
  const smooth = (lo,hi,x) => {
    const t = clamp((x-lo)/(hi-lo));
    return t*t*(3-2*t);
  };
  function setPlate(active) {
    if (registered === active) return;
    registered = active;
    cover.classList.toggle('with-portrait',active);
    measure();
  }
  // Do not suppress the original photograph until its pixels and WebGL
  // are both available. The two sections keep the same total height.
  if (photo?.decode && profile && CSS.supports('height: 100svh')) {
    photo.decode().then(() => {
      portrait = portraitPoints(photo,budget);
      if (portrait && drawSky) setPlate(true);
    }).catch(() => { /* Keep the ordinary photograph on decode or CORS failure. */ });
  }

  function compose(view, progress) {
    if (view.lastPassage === progress && view.plate) return;
    const w = view.width, h = view.height;
    const dawn = smooth(.415,.655,progress);
    const land = smooth(.745,.966,progress);
    const print = smooth(.864,.989,progress);
    const text = smooth(.857,.968,progress);
    const diameter = min(w*.925,h*.79);
    const final = view.print;
    const remaining = (1-progress)*view.run;
    const targetY = max(remaining + final.y, final.sticky);
    const d = diameter + (final.size-diameter)*land;
    const x = w*.5 + (final.x-w*.5)*land;
    const y = h*.5 + (targetY-h*.5)*land;
    view.plate = [x,y,d,progress];
    // Blend onto the real <img> at the exact position of the point cloud.
    view.lastPassage = progress;
    hero.style.setProperty('--dawn', (1-dawn)*100+'%');
    hero.style.setProperty('--night-left',1-dawn);
    hero.style.setProperty('--exposure',dawn ? 'difference' : 'screen');
    hero.style.setProperty('--grains',1-print);
    profile.style.setProperty('--print',text ? min(1,print/text) : 0);
    profile.style.setProperty('--controls',text ? 'auto' : 'none');
    profile.style.setProperty('--byline',text);
    const k = d/final.size;
    photo.parentElement.style.setProperty('--register', print > 0 && print < 1 ?
      'translate('+(x-final.x)/view.density+'px,'+(y-targetY)/view.density+'px) scale('+k+')' : 'none');
  }

  function resize(view) {
    const {canvas,scene} = view;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const density = min(devicePixelRatio || 1, 2, (scene ? 1640 : 2200)/max(w,h));
    const width = Math.round(w*density), height = Math.round(h*density);
    view.width = width;
    view.height = height;
    const portrait = compact.matches;
    const radius = portrait ? min(width*.389, height*.192) : min(width*.244,height*.314);
    const unit = !scene ? radius : scene === 8 ? width*.37
      : scene <= 3 || scene >= 9 ? min(width/2.72,height/2.46)
      : scene === 4 ? min(width*.43,height*.365)
      : scene === 6 ? width*.398 : scene === 5 && width < height*1.18
        ? min(width/3.75,height/4.55) : min(width/5.1,height*.79);
    const scale = !scene ? max(.86, (unit/242)**.73) : max(.84, min(1.7,density*.84));
    view.home = portrait ? [.5, .661] : [.645, .463];
    view.pose = [...(scene ? [.5, .5] : view.home), unit, scale];
    if (!scene) view.count = small.matches ? 55000 : budget;
    else if (scene === 6) view.count = 19000;
    else if (scene === 8) view.count = 16000;
    else if (scene <= 3 || scene >= 9) view.count = min(grains,max(8500,Math.round(unit*unit*1.56/(density*density))));
    else view.count = small.matches ? 31000 : 68000;
    view.radius = unit;
    if (!scene && registered) {
      const box = photo.parentElement;
      const cssWidth = box.offsetWidth;
      const column = box.parentElement.getBoundingClientRect();
      view.density = density;
      view.run = max(1,cover.offsetHeight-h)*density;
      view.scrollStart = scrollY + cover.getBoundingClientRect().top;
      view.print = {
        size: cssWidth*density,
        sticky: ((parseFloat(getComputedStyle(box.parentElement).top)||0)+cssWidth/2)*density,
        x: (column.left+column.width/2)*density,
        y: (profile.getBoundingClientRect().top-cover.getBoundingClientRect().bottom+h+cssWidth/2)*density
      };
      view.lastPassage = null;
    }
    view.start = innerHeight / (innerHeight + view.subject.offsetHeight);
    view.dirty = true;
  }

  function position(element) {
    const box = element.getBoundingClientRect();
    return clamp((innerHeight-box.top)/(innerHeight+box.height));
  }

  function draw(view, dt) {
    const {scene, target, pointer, pose, timeline, start, home} = view;
    const animated = enabled();
    if (animated) view.clock += dt;
    else view.clock = scene === 3 ? .1 : 4;
    const now = view.clock;
    // Without view timelines, the same position is read from the layout.
    const progress = timeline ? timeline.currentTime?.value / 100 : scene ? position(view.subject) : NaN;
    let passage = scene ? .5 : animated ? travel : 0;
    if (animated && Number.isFinite(progress)) {
      passage = scene ? progress : clamp((progress - start) / max(.02,1 - 2*start));
    }
    // Where the lines cannot wait for the picture, the picture goes first.
    if (scene === 4 && !canTrack) passage = max(.5,passage);
    if (!scene) {
      if (registered && animated) {
        const f = clamp((scrollY-view.scrollStart)*view.density/view.run);
        compose(view,f);
        passage = min(1,f*1.82);
      } else view.plate = null;
      const k = clamp((passage-.107)*2.18);
      const shift = k*k*(3-2*k);
      pose[0] = home[0] + (.5-home[0])*shift;
      pose[1] = home[1] + (.5-home[1])*shift;
      pose[2] = min(view.width*.5,view.height*.36)*shift + view.radius*(1-shift);
    }
    const ease = 1-exp(-7*dt);
    if (view.pages) {
      const page = view.pages[view.leaf];
      const value = page?.timeline ? page.timeline.currentTime?.value : page && position(page.piece)*100;
      const progress = Number.isFinite(value) ? value/100 : .5;
      const pivot = page?.turn?.currentTime?.value;
      const turn = Number.isFinite(pivot) ? clamp((pivot-16)/25) : page?.passed ? 1 : 0;
      view.progress += (progress-view.progress)*ease;
      view.turn += (turn-view.turn)*ease;
      view.blend = min(1, view.blend + dt / 1.7);
    } else view.progress = passage;
    if (!animated) {
      view.blend = 1;
      view.turn = 0;
      view.progress = .5;
    }
    for (let i=0; i<3; i++) pointer[i] += (target[i]-pointer[i])*ease;
    if (!scene && drawSky === undefined) {
      drawSky = renderer(view.canvas,false,budget) || null;
      cover.classList.toggle('no-depth', !drawSky);
      if (!drawSky) cover.classList.remove('tracked');
      else if (portrait) setPlate(true);
    }
    if (scene && drawInk === undefined) drawInk = renderer(plate,true,68000) || null;
    const render = scene ? drawInk : drawSky;
    render?.(view,now,passage,animated ? verse : 0);
    view.dirty = false;
  }

  // Render only visible plates. A request to pause or reduce motion draws
  // one still frame, including after a resize, and cancels the loop.
  function paint(stamp) {
    frame = 0;
    if (document.hidden) return;
    const motion = enabled();
    let running = false;
    for (const view of views.values()) {
      if (!view.visible || !view.width) continue;
      if (motion || view.dirty) {
        const interval = view.scene ? 31 : 15;
        if (!view.dirty && stamp - view.last < interval) {
          if (view.scene ? drawInk : drawSky) running = true;
          continue;
        }
        draw(view, min(.075,(stamp-view.last)/1000));
        view.last = stamp;
      }
      if (view.scene ? drawInk : drawSky) running = true;
    }
    if (motion && running) schedule();
  }
  function schedule() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(paint);
  }
  const visible = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const view = views.get(entry.target);
      view.visible = entry.isIntersecting;
      view.dirty = true;
      if (!view.scene) {
        hero.classList.toggle('in-view',view.visible);
        if (registered && !view.visible && entry.boundingClientRect.top < 0) compose(view,1);
      }
      if (!view.visible) {
        view.target.fill(0); view.pointer.fill(0); view.tap[2] = -10; view.blend = 1;
        if (!view.scene) verse = 0;
      }
    }
    schedule();
  });
  function measure() {
    for (const view of views.values()) resize(view);
    schedule();
  }
  const trackPage = subject => canTrack && subject
    ? new ViewTimeline({subject, inset:[CSS.px(0),CSS.px(0)]}) : null;
  document.querySelectorAll('canvas[data-scene]').forEach(canvas => {
    const scene = Number(canvas.dataset.scene);
    const subject = canvas.closest('.zone, .breath, .overture, .chapter, .prelude, .cluster');
    const region = scene ? subject : hero;
    const view = {
      scene, canvas, subject, timeline:trackPage(subject), ctx:scene ? canvas.getContext('2d',{alpha:false}) : null,
      pointer:[0,0,0], target:[0,0,0], tap:[0,0,-10], clock:0, last:0,
      from:0, leaf:0, blend:1, progress:.5, turn:0, oldTurn:0, names:kuScenes.zones[scene], lead:subject.matches('.zone') ? 1 : 0
    };
    if (subject.matches('.zone, .cluster')) {
      view.pages = Array.from(subject.querySelectorAll('.fragment'), piece => {
        const pivot = piece.querySelector('[data-turn]');
        const page = {piece,timeline:trackPage(piece),turn:trackPage(pivot)};
        if (pivot && !page.turn) {
          new IntersectionObserver(([entry]) => {
            page.passed = entry.isIntersecting || entry.boundingClientRect.top < 0;
          }, {rootMargin:'0px 0px -' + Math.round(innerHeight*.34) + 'px'}).observe(pivot);
        }
        return page;
      });
      canvas.addEventListener('readingchange', event => {
        if (view.leaf === event.detail) return;
        if (view.blend >= .5) {
          view.from = view.leaf;
          view.oldTurn = view.turn;
        }
        view.turn = 0;
        view.leaf = event.detail;
        view.blend = enabled() && view.visible && view.from !== view.leaf ? 0 : 1;
        view.dirty = true;
        schedule();
      });
    }
    if (scene && !view.ctx) return;
    views.set(canvas,view);
    visible.observe(canvas);
    if (view.names) ahead.observe(canvas);
    function point(event) {
      if (!enabled() || !view.width) return;
      const target = view.target;
      if (event.target.closest('a,button')) { target.fill(0); return; }
      // Project movement over the prose into the drawing, so the eye and
      // pointer can stay on the same line while the particles stir.
      const column = event.target.closest('.fragment, .profile-summary');
      const {left,top,width,height} = (column || canvas).getBoundingClientRect();
      const [x,y,unit] = view.pose;
      target[0] = ((event.clientX-left)/width-x)*view.width/unit;
      target[1] = ((event.clientY-top)/height-y)*view.height/unit;
      if (column) {
        target[0] = (event.clientX-left)/width*1.94-.97;
        target[1] = (event.clientY-top)/height*1.54-.77;
      }
      target[2] = column ? .78 : 1;
      if (event.type === 'pointerdown') view.tap = [target[0],target[1],view.clock];
    }
    const release = () => view.target.fill(0);
    region.addEventListener('pointermove',point,{passive:true});
    region.addEventListener('pointerdown',point,{passive:true});
    region.addEventListener('pointerleave',release);
    region.addEventListener('pointercancel',release);
    region.addEventListener('pointerup',e => { if (e.pointerType === 'touch') release(); });
  });
  hero.querySelectorAll('.hero-lines a').forEach((link,index) => {
    const emphasize = () => { verse = index+1; };
    const restore = () => { verse = 0; };
    link.addEventListener('pointerenter',emphasize);
    link.addEventListener('focus',emphasize);
    link.addEventListener('pointerleave',restore);
    link.addEventListener('blur',restore);
  });
  for (const canvas of [plate,hero.querySelector('canvas')]) {
    canvas.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      if (canvas === plate) {
        drawInk = null;
        for (const view of views.values()) if (view.scene) view.canvas.classList.remove('ready');
      }
      else {
        drawSky = null;
        canvas.classList.remove('ready');
        cover.classList.add('no-depth');
        setPlate(false);
        cover.classList.remove('tracked');
      }
    });
    canvas.addEventListener('webglcontextrestored', () => {
      if (canvas === plate) {
        drawInk = undefined;
      }
      else {
        drawSky = undefined;
        cover.classList.remove('no-depth');
        if (!canTrack) cover.classList.add('tracked');
      }
      measure();
    });
  }
  document.addEventListener('visibilitychange', schedule);
  window.addEventListener('resize',measure,{passive:true});
  new MutationObserver(() => {
    for (const view of views.values()) {
      view.target.fill(0); view.pointer.fill(0); view.tap[2] = -10; view.blend = 1;
    }
    measure();
  }).observe(root,{attributes:true,attributeFilter:['data-motion']});
  measure();
})();
