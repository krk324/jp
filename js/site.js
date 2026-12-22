(() => {
  'use strict';

  const root = document.documentElement;
  const control = document.querySelector('.motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const menu = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.hero-index');
  const index = document.querySelector('.chapter-nav');
  const labels = Array.from(index.children);
  const links = Array.from(index.querySelectorAll('a'));
  const chapters = links.map(link => document.querySelector(link.hash));
  const practices = document.getElementById('practices');
  let moving = !reduced.matches;
  let scrollFrame = 0;
  let reading = -1;
  let heroHeight, scrollRange, offsets, labelOffsets, nightStart, nightEnd;

  // Keep initial jumps into the footer in sync with the expanded stories.
  if (location.hash === '#contact' || location.hash === '#jugyuzu') {
    root.classList.add('entering-contact');
    window.addEventListener('pageshow', () => {
      root.classList.remove('entering-contact');
    }, { once: true });
  }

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
    // Let the stories flow. Only the two reference lists start folded.
    expand(!!button.closest('.stories, .cluster'));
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

  // The sticky frame fills the viewport before leaving at the top. Older
  // WebKit can use its visible fraction to reveal lines without a timer.
  if (!CSS.supports('(animation-timeline: view()) and (animation-range: entry 0% entry 100%)') &&
      'IntersectionObserver' in window) {
    const thresholds = [.51, .62, .69];
    const verses = new IntersectionObserver(entries => {
      for (const {target, boundingClientRect, intersectionRatio} of entries) {
        const shown = boundingClientRect.top <= 0 ? 1 : intersectionRatio;
        target.dataset.lines = thresholds.filter(step => shown >= step).length;
      }
    }, {threshold: thresholds});
    document.querySelectorAll('.breath-frame').forEach(frame => verses.observe(frame));
  }

  // Give artwork a head start. Observe the actual ink, not its surrounding white space.
  const arrivals = [
    '.portrait', '.name-block', '.name-social', '.profile-heading', '.overview-title',
    '.overview-body', '.career-snapshot', '.zone-head',
    '.chapter', '.cluster-head',
    '.appendix', '.footer-kicker', '.footer-intro', '.footer-group', '.footer-sign',
  ];
  const waiting = new Set(document.querySelectorAll(arrivals.join(',')));
  const atEdge = new Map();
  const nextCue = new WeakMap();
  let readingObserver, edgeObserver, inset;

  function reveal(scene, animate = moving) {
    if (!waiting.delete(scene)) return;
    readingObserver.unobserve(scene);
    edgeObserver.unobserve(scene);
    clearTimeout(atEdge.get(scene));
    atEdge.delete(scene);
    scene.classList.remove('is-waiting');
    if (!animate || scene.contains(document.activeElement)) return;
    // Keep a short beat between neighbours even if they crossed on separate frames.
    // Expired cues cost nothing when scrolling slowly. Never build a long queue.
    const now = performance.now();
    const group = scene.parentElement;
    const lag = Math.min(820, Math.max(0, (nextCue.get(group) || 0) - now));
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
      target.classList.add('is-waiting');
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

  // A small, keyboard-accessible table of contents lives beside each drawing.
  // Nothing hijacks the native scroll. One line across the reading area cues
  // the plate, including on reverse scroll and after a fragment is folded.
  const leaves = new Map();
  for (const section of document.querySelectorAll('.zone, .cluster')) {
    const canvas = section.querySelector('.ink-field');
    const pieces = Array.from(section.querySelectorAll('.fragment'));
    const titles = pieces.map(piece => piece.querySelector('.fragment-toggle'));
    const head = section.querySelector('.zone-head');
    const rail = head && document.createElement('nav');
    if (head) {
      rail.className = 'folio';
      rail.setAttribute('aria-labelledby', section.getAttribute('aria-labelledby'));
      head.append(rail);
    }
    let current;
    const turnTo = i => {
      if (i === current) return;
      if (rail) {
        rail.children[current]?.removeAttribute('aria-current');
        rail.children[i]?.setAttribute('aria-current', 'step');
      }
      current = i;
      canvas.dispatchEvent(new CustomEvent('readingchange', {detail: i}));
    };
    // Every chapter opens on its numeral, one brushstroke at a time.
    if (head) {
      const opening = document.createElement('div');
      opening.className = 'frontispiece';
      opening.setAttribute('aria-hidden', 'true');
      section.querySelector('.stories').prepend(opening);
      leaves.set(opening, () => turnTo(-1));
    }
    pieces.forEach((piece, i) => {
      if (head) {
        const link = document.createElement('a');
        // Reuse the author's line-break opportunities as movable phrases.
        const heading = titles[i].querySelector('.frag-text');
        let order = 0;
        for (const node of Array.from(heading.childNodes)) {
          if (node.nodeType !== Node.TEXT_NODE || !node.textContent.trim()) continue;
          const phrase = document.createElement('span');
          phrase.className = 'line-unit';
          phrase.style.setProperty('--offset', (order++ * 4) + '%');
          node.replaceWith(phrase);
          phrase.append(node);
        }
        piece.style.setProperty('--leaf', '--leaf-' + i);
        link.style.setProperty('--leaf', '--leaf-' + i);
        link.href = '#' + titles[i].id;
        link.textContent = String(i + 1).padStart(2, '0');
        link.title = titles[i].textContent.trim();
        link.setAttribute('aria-label', link.title);
        link.addEventListener('click', event => {
          if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
          if (titles[i].getAttribute('aria-expanded') === 'false') titles[i].click();
        });
        rail.append(link);
      }
      leaves.set(piece, () => turnTo(i));
    });
    turnTo(head && moving ? -1 : 0);
  }

  let focusObserver;
  function watchReading() {
    if (!('IntersectionObserver' in window)) return;
    focusObserver?.disconnect();
    const top = Math.round(innerHeight * (innerWidth <= 760 && innerHeight > 530 ? .64 : .53));
    const bottom = Math.max(0, innerHeight - top - 2);
    focusObserver = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) leaves.get(entry.target)();
    }, {rootMargin: '-' + top + 'px 0px -' + bottom + 'px'});
    leaves.forEach((_, piece) => focusObserver.observe(piece));
  }

  function measure() {
    offsets = chapters.map(chapter => chapter.getBoundingClientRect().top + scrollY);
    labelOffsets = labels.map(label => label.offsetTop + (label.offsetHeight - index.offsetHeight) / 2);
    const night = practices.getBoundingClientRect();
    // The labels change over halfway through dusk.
    nightStart = night.top + scrollY + innerHeight * .34;
    nightEnd = night.bottom + scrollY;
    // The portrait overlaps the last viewport of the sky.
    heroHeight = offsets[0] - parseFloat(getComputedStyle(chapters[0]).marginTop);
    scrollRange = Math.max(0, root.scrollHeight - innerHeight);
    scheduleUpdate();
  }

  function update() {
    scrollFrame = 0;
    const y = scrollY;
    const middle = y + innerHeight / 2;
    root.classList.toggle('is-reading', y > heroHeight - Math.min(210, innerHeight * .27));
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
      // The paper warms as the story comes home.
      root.dataset.chapter = active;
      links.forEach((link, index) => {
        if (index === active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }
  }

  function scheduleUpdate() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(update);
  }

  function setMotion(on) {
    moving = on;
    root.dataset.motion = on ? 'on' : 'off';
    scheduleUpdate();
    control.hidden = false;
    control.setAttribute('aria-pressed', String(on));
    control.querySelector('.motion-label').textContent = on ? 'MOTION ON' : 'MOTION OFF';
    control.title = on ? '動きを止める' : '動きを再生する';
    if (!on) {
      root.classList.add('past-intro');
      document.querySelectorAll('.is-visible').forEach(el => el.classList.remove('is-visible'));
    }
  }

  // Only load the walking page's forest when the invitation is close to view.
  // The link and session details remain available without canvas or scripting.
  const invitation = document.querySelector('.walk-invite');
  if (invitation && !('IntersectionObserver' in window)) invitation.classList.add('no-forest');
  if (invitation && 'IntersectionObserver' in window) {
    const forest = invitation.querySelector('.walk-forest');
    let paint, inView = false, frame = 0, last = 0, time = 0;
    function render(now) {
      frame = 0;
      if (!inView || document.hidden || !paint) return;
      if (!moving || !last || now - last >= 40) {
        if (moving && last) time += Math.min(0.08, (now - last) / 1000);
        paint(time, !moving);
        last = now;
        if (!invitation.classList.contains('has-forest')) invitation.classList.add('has-forest');
      }
      if (moving) frame = requestAnimationFrame(render);
    }
    function refresh() {
      last = 0;
      if (!frame && paint && inView && !document.hidden) frame = requestAnimationFrame(render);
    }
    const load = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return;
      load.disconnect();
      try {
        await import('../walking-coaching/scenery.js?v=0905a11b405e');
        await import('../walking-coaching/passage.js?v=513495d92dd53527');
        paint = window.walkScenes.forest(forest);
      } catch {
        invitation.classList.add('no-forest');
        return;
      }
      new IntersectionObserver(([view]) => {
        inView = view.isIntersecting;
        refresh();
      }).observe(invitation);
      if ('ResizeObserver' in window) new ResizeObserver(refresh).observe(forest);
      new MutationObserver(refresh).observe(root, { attributeFilter: ['data-motion'] });
      document.addEventListener('visibilitychange', refresh);
    }, { rootMargin: '480px 0px' });
    load.observe(invitation);
  }

  control.addEventListener('click', () => setMotion(!moving));
  reduced.addEventListener('change', () => setMotion(!reduced.matches));
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', measure, { passive: true });
  window.addEventListener('resize', watchReading, { passive: true });
  window.addEventListener('resize', watchArrivals, { passive: true });
  window.addEventListener('pageshow', measure);
  if ('ResizeObserver' in window) {
    new ResizeObserver(measure).observe(document.body);
  } else {
    document.addEventListener('transitionend', measure);
    window.addEventListener('load', measure);
  }
  if (document.fonts) document.fonts.ready.then(measure);
  setMotion(moving);
  measure();
  watchReading();
  watchArrivals();
})();
