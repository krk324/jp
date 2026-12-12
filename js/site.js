(() => {
  'use strict';

  const root = document.documentElement;
  const hero = document.querySelector('.hero');
  const control = document.querySelector('.motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const menu = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.hero-index');
  const index = document.querySelector('.chapter-nav');
  const labels = Array.from(index.children);
  const links = Array.from(index.querySelectorAll('a'));
  const chapters = links.map(link => document.querySelector(link.hash));
  const practices = document.getElementById('practices');
  const art = hero.querySelector('.ink-art');
  const canvas = hero.querySelector('.ink-dust');
  const ctx = canvas?.getContext('2d');
  let moving = !reduced.matches;
  let visible = false;
  let scrollFrame = 0;
  let inkFrame = 0;
  let reading = -1;
  let heroHeight, scrollRange, offsets, labelOffsets, nightStart, nightEnd;

  // Each fragment is independently readable, including with scripting disabled.
  document.querySelectorAll('.fragment-toggle').forEach(button => {
    const detail = document.getElementById(button.getAttribute('aria-controls'));
    if (!detail) return;
    const expand = open => {
      button.setAttribute('aria-expanded', String(open));
      button.classList.toggle('is-open', open);
      detail.classList.toggle('is-open', open);
      detail.inert = !open;
      detail.setAttribute('aria-hidden', String(!open));
    };
    button.disabled = false;
    expand(false);
    button.addEventListener('click', () => {
      expand(button.getAttribute('aria-expanded') !== 'true');
      measure();
    });
  });
  root.classList.add('js-ready');

  function openMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
  }
  menu.addEventListener('click', () => openMenu(menu.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) openMenu(false);
  });
  document.addEventListener('focusin', event => {
    if (!menu.contains(event.target) && !nav.contains(event.target)) openMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      openMenu(false);
      menu.focus();
    }
  });

  // Give artwork a head start. Observe the actual ink, not its surrounding white space.
  const arrivals = [
    '.portrait', '.name-block', '.name-social', '.profile-heading', '.overview-title',
    '.overview-body', '.career-snapshot', '.zone-head', '.stories .fragment',
    '.breath-mark', '.breath-circle', '.chapter', '.cluster-head', '.cluster .fragment',
    '.appendix', '.footer-kicker', '.footer-intro', '.footer-group', '.footer-sign',
  ];
  const waiting = new Set(document.querySelectorAll(arrivals.join(',')));
  const atEdge = new Map();
  const nextCue = new WeakMap();
  let readingObserver, edgeObserver, inset;
  const sceneFor = target => target.closest('.breath') || target;

  function reveal(target, animate = moving) {
    if (!waiting.delete(target)) return;
    readingObserver.unobserve(target);
    edgeObserver.unobserve(target);
    clearTimeout(atEdge.get(target));
    atEdge.delete(target);
    const scene = sceneFor(target);
    scene.classList.remove('is-waiting');
    if (!animate || scene.contains(document.activeElement)) return;
    // Keep a short beat between neighbours even if they crossed on separate frames.
    // Expired cues cost nothing when scrolling slowly. Never build a long queue.
    const now = performance.now();
    const group = scene.parentElement;
    const lag = Math.min(820, Math.max(0, (nextCue.get(group) || 0) - now));
    if (scene.matches('.zone-head')) nextCue.set(group.querySelector('.stories'), now + 510);
    if (scene.matches('.profile-heading')) nextCue.set(group.querySelector('.profile-summary'), now + 160);
    nextCue.set(group, now + lag + (scene.matches('.overview-title') ? 720 : 145));
    if (lag) scene.style.setProperty('--lag', Math.round(lag) + 'ms');
    scene.classList.add('is-visible');
  }

  function watchArrivals() {
    if (!('IntersectionObserver' in window) || !waiting.size) return;
    // A pixel inset stays proportional to height even on wide screens.
    const next = Math.min(220, Math.round(innerHeight * .21));
    if (next === inset) return;
    inset = next;
    readingObserver?.disconnect();
    readingObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        reveal(entry.target, moving && entry.boundingClientRect.top >= 0);
      }
    }, { rootMargin: '0px 0px -' + inset + 'px' });
    // If the reader stops near the fold, let the remaining lines settle into view.
    edgeObserver ??= new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) {
        clearTimeout(atEdge.get(target));
        atEdge.delete(target);
        if (isIntersecting && waiting.has(target)) {
          atEdge.set(target, setTimeout(() => reveal(target), 900));
        }
      }
    });
    for (const target of waiting) {
      sceneFor(target).classList.add('is-waiting');
      edgeObserver.observe(target);
      readingObserver.observe(target);
    }
  }
  // Keyboard navigation and activation always take priority over the reveal.
  function showControl(event) {
    const scene = event.target.closest('button, a')?.closest('.is-waiting, .is-visible');
    if (!scene) return;
    reveal(scene, false);
    scene.classList.remove('is-visible');
  }
  document.addEventListener('focusin', showControl);
  document.addEventListener('click', showControl);

  function measure() {
    offsets = chapters.map(chapter => chapter.getBoundingClientRect().top + scrollY);
    labelOffsets = labels.map(label => label.offsetTop + (label.offsetHeight - index.offsetHeight) / 2);
    nightStart = practices.getBoundingClientRect().top + scrollY;
    nightEnd = nightStart + practices.offsetHeight;
    heroHeight = hero.offsetHeight;
    scrollRange = Math.max(0, root.scrollHeight - innerHeight);
    resizeInk();
    scheduleUpdate();
  }

  function update() {
    scrollFrame = 0;
    const y = scrollY;
    const middle = y + innerHeight / 2;
    root.classList.toggle('is-reading', y > heroHeight * .72);
    // Each label may cross the dark practices section at a different time.
    labels.forEach((label, i) => {
      const position = middle + labelOffsets[i];
      label.classList.toggle('on-night', position >= nightStart && position <= nightEnd);
    });
    const line = y + Math.min(innerHeight * .31, 245);
    let active = 0;
    offsets.forEach((offset, index) => { if (offset <= line) active = index; });
    if (scrollRange && y >= scrollRange - 4) active = links.length - 1;
    if (reading !== active) {
      reading = active;
      links.forEach((link, index) => {
        if (index === active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }
    const inView = y < heroHeight && !document.hidden;
    if (visible !== inView) {
      visible = inView;
      hero.classList.toggle('in-view', visible);
      syncInk();
    }
  }

  function scheduleUpdate() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(update);
  }

  function setMotion(on) {
    moving = on;
    root.dataset.motion = on ? 'on' : 'off';
    control.hidden = false;
    control.setAttribute('aria-pressed', String(on));
    control.querySelector('.motion-label').textContent = on ? 'MOTION ON' : 'MOTION OFF';
    control.title = on ? '動きを止める' : '動きを再生する';
    if (!on) {
      root.classList.add('past-intro');
      trailStart = null;
      splashes.length = 0;
      ctx?.clearRect(0, 0, size, size);
      resetInk();
      document.querySelectorAll('.is-visible').forEach(el => el.classList.remove('is-visible'));
      document.querySelectorAll('.vignette').forEach(resetIllustration);
    }
    syncInk();
  }

  function resetIllustration(illustration) {
    illustration.style.removeProperty('--look-x');
    illustration.style.removeProperty('--look-y');
  }
  document.querySelectorAll('.vignette').forEach(illustration => {
    illustration.addEventListener('pointermove', event => {
      if (!moving || event.pointerType === 'touch') return;
      const rect = illustration.getBoundingClientRect();
      illustration.style.setProperty('--look-x', ((event.clientX - rect.left) / rect.width - .5) * -5 + '%');
      illustration.style.setProperty('--look-y', ((event.clientY - rect.top) / rect.height - .5) * -5 + '%');
    });
    illustration.addEventListener('pointerleave', () => resetIllustration(illustration));
  });

  // Ink fragments drift along the brush's circumference. A tap lifts a small
  // number of grains off the page, leaving the original artwork untouched.
  let size = 0;
  let last = 0;
  let time = 0;
  const tau = Math.PI * 2;
  const flecks = Array.from({ length: 58 }, () => ({
    angle: Math.random() * tau,
    radius: .35 + Math.random() * .14,
    weight: .32 + Math.random() ** 3 * 1.25,
    phase: Math.random() * tau,
  }));
  const splashes = [];
  let pointer = null;
  // 見跡 → 人牛倶忘. Paired impressions recede from the brush into blank paper.
  const tracks = [
    [.505, .777, -.98, 1], [.418, .744, -.79, .87],
    [.379, .661, -.48, .73], [.327, .591, -.18, .61], [.338, .514, .06, .48],
  ];
  let trailStart = 1.08;
  function drawTrail(elapsed) {
    if (elapsed < 0) return;
    if (elapsed > 3.1) { trailStart = null; return; }
    tracks.forEach(([x, y, angle, scale], i) => {
      const age = elapsed - i * .32;
      if (age < 0 || age > 1.8) return;
      const radius = size * .016 * scale;
      ctx.save();
      ctx.translate(size * x, size * y);
      ctx.rotate(angle);
      ctx.scale(radius, radius);
      ctx.globalAlpha = .66 * scale * Math.min(1, age / .23) * Math.min(1, (1.8 - age) / 1.25);
      ctx.beginPath();
      ctx.moveTo(-.13, -1);
      ctx.bezierCurveTo(-.84, -.51, -.99, .83, -.42, .87);
      ctx.bezierCurveTo(-.05, .89, -.02, .3, -.13, -1);
      ctx.moveTo(.13, -.93);
      ctx.bezierCurveTo(.04, .12, .02, 1, .45, .8);
      ctx.bezierCurveTo(.95, .61, .74, -.52, .13, -.93);
      ctx.fill();
      ctx.restore();
    });
  }
  function resizeInk() {
    if (!ctx || !art || size === art.clientWidth) return;
    size = art.clientWidth;
    const scale = Math.min(devicePixelRatio || 1, 2, 1500 / Math.max(1, size));
    canvas.width = canvas.height = Math.round(size * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }
  function dot(x, y, weight, opacity) {
    ctx.globalAlpha = opacity;
    ctx.beginPath();
    ctx.ellipse(x, y, weight, .75 * weight, x * .2, 0, tau);
    ctx.fill();
  }
  function drawInk(now) {
    inkFrame = requestAnimationFrame(drawInk);
    if (now - last < 1000 / 30) return;
    time += Math.min((now - last) / 1000, .08);
    last = now;
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#151514';
    if (trailStart !== null) drawTrail(time - trailStart);
    const unit = Math.min(1.34, Math.max(.72, size / 610));
    for (const grain of flecks) {
      const beat = time * .62 + grain.phase;
      const angle = grain.angle + .06 * Math.sin(beat * .35);
      const r = size * (grain.radius + .008 * Math.cos(beat));
      let x = size / 2 + Math.cos(angle) * r;
      let y = size / 2 + Math.sin(angle) * r;
      if (pointer) {
        const dx = x - pointer.x;
        const dy = y - pointer.y;
        const pressure = .53 * Math.exp(-(dx * dx + dy * dy) / (size * size * .017));
        x += dx * pressure;
        y += dy * pressure;
      }
      dot(x, y, grain.weight * unit, .25 + .2 * Math.sin(beat));
    }
    for (let i = splashes.length - 1; i >= 0; i--) {
      const stroke = splashes[i];
      const t = (time - stroke.start) / 2;
      if (t >= 1) { splashes.splice(i, 1); continue; }
      const reach = (1 - (1 - t) ** 4) * unit;
      for (const grain of stroke.grains) {
        dot(stroke.x + grain.dx * reach, stroke.y + grain.dy * reach + 18 * t * t,
          grain.weight * unit, .63 * (1 - t) ** 2);
      }
    }
    ctx.globalAlpha = 1;
  }
  function syncInk() {
    if (inkFrame) cancelAnimationFrame(inkFrame);
    inkFrame = 0;
    if (moving && visible && ctx && size) {
      last = performance.now();
      inkFrame = requestAnimationFrame(drawInk);
    }
  }
  function resetInk() {
    pointer = null;
    art?.style.removeProperty('--ink-x');
    art?.style.removeProperty('--ink-y');
  }
  function touchInk(event) {
    if (!moving || !art || !size || event.target.closest('a, button')) return;
    const box = art.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    if (Math.hypot(x / size - .5, y / size - .5) > .5) { resetInk(); return; }
    pointer = { x, y };
    art.style.setProperty('--ink-x', (x - size / 2) * .035 + 'px');
    art.style.setProperty('--ink-y', (y - size / 2) * .035 + 'px');
    if (event.type !== 'pointerdown' || splashes.length >= 4) return;
    if (trailStart === null) trailStart = time;
    const grains = Array.from({ length: 23 }, () => {
      const angle = Math.random() * tau;
      const r = 9 + Math.random() ** 2 * 78;
      return { dx: Math.cos(angle) * r, dy: Math.sin(angle) * r, weight: .4 + Math.random() ** 3 * 2.7 };
    });
    splashes.push({ x, y, start: time, grains });
  }
  hero.addEventListener('pointermove', touchInk, { passive: true });
  hero.addEventListener('pointerdown', touchInk, { passive: true });
  hero.addEventListener('pointerleave', resetInk);
  hero.addEventListener('pointercancel', resetInk);
  control.addEventListener('click', () => setMotion(!moving));
  reduced.addEventListener('change', () => setMotion(!reduced.matches));
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', measure, { passive: true });
  window.addEventListener('resize', watchArrivals, { passive: true });
  window.addEventListener('pageshow', measure);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      visible = false;
      hero.classList.remove('in-view');
      syncInk();
    } else scheduleUpdate();
  });
  if ('ResizeObserver' in window) {
    new ResizeObserver(measure).observe(document.body);
  } else {
    document.addEventListener('transitionend', measure);
    window.addEventListener('load', measure);
  }
  if (document.fonts) document.fonts.ready.then(measure);
  setMotion(moving);
  measure();
  watchArrivals();
})();
