(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const all = (s) => [...document.querySelectorAll(s)];
  const root = document.documentElement;
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = media.matches;
  const toggle = $('.motion-toggle');
  const nav = $('.nav');
  const menuToggle = $('.menu-toggle');
  const menu = $('#menu');
  function setMenu(open) {
    nav.classList.toggle('open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
  }
  menuToggle.addEventListener('click', () => {
    const open = !nav.classList.contains('open');
    setMenu(open);
    if (open) menu.querySelector('a').focus({ preventScroll: true });
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.menu-toggle')) setMenu(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      setMenu(false);
      menuToggle.focus();
    }
  });
  nav.addEventListener('focusout', (e) => {
    if (e.relatedTarget && !nav.contains(e.relatedTarget)) setMenu(false);
  });
  const entrance = $('.approach-path');
  const hero = $('.hero');
  let contrastAt = 64;
  let movingUntil = 0;
  function bar() {
    movingUntil = performance.now() + 550;
    nav.classList.toggle('solid', scrollY > contrastAt);
  }
  function measureEntrance() {
    contrastAt = Math.max(64, (entrance.offsetHeight - hero.offsetHeight) * 0.79);
    bar();
  }
  addEventListener('scroll', bar, { passive: true });
  new ResizeObserver(measureEntrance).observe(entrance);
  measureEntrance();

  // A short, optional soundscape. Filtered noise for wind and a pair of answering birds.
  const sound = $('.sound');
  const quiet = $('.quiet');
  const Audio = window.AudioContext || window.webkitAudioContext;
  let context,
    bus,
    songTimer,
    muteTimer,
    sessionTimer,
    listening = false,
    on = false;
  function setupAudio() {
    if (context) return;
    context = new Audio();
    bus = context.createGain();
    bus.gain.value = 0;
    bus.connect(context.destination);
    const samples = context.sampleRate * 6;
    const noise = context.createBuffer(1, samples, context.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < samples; i++) data[i] = Math.random() * 2 - 1;
    for (const [freq, gain, rate] of [
      [530, 0.19, 0.091],
      [1750, 0.044, 0.18],
      [230, 0.21, 0.12],
    ]) {
      const rustle = context.createBufferSource();
      rustle.buffer = noise;
      rustle.loop = true;
      const band = context.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = freq;
      band.Q.value = 0.68;
      const level = context.createGain();
      level.gain.value = gain;
      const wind = context.createOscillator();
      wind.frequency.value = rate;
      const depth = context.createGain();
      depth.gain.value = freq * 0.35;
      wind.connect(depth).connect(band.frequency);
      rustle.connect(band).connect(level).connect(bus);
      wind.start();
      rustle.start(0, Math.random() * 5);
    }
  }
  function song() {
    const pitch = 1780 + Math.random() * 830;
    const side = context.createStereoPanner?.();
    if (side) {
      side.pan.value = Math.random() * 1.6 - 0.8;
      side.connect(bus);
    }
    for (const [offset, length, from, to] of [
      [0, 0.22, 1, 1.46],
      [0.29, 0.1, 1.36, 1.02],
      [0.45, 0.2, 1.29, 0.87],
    ]) {
      const bird = context.createOscillator();
      const vol = context.createGain();
      const start = context.currentTime + offset + 0.22;
      bird.frequency.setValueAtTime(from * pitch, start);
      bird.frequency.exponentialRampToValueAtTime(to * pitch, start + length);
      vol.gain.setValueAtTime(0, start);
      vol.gain.linearRampToValueAtTime(0.034, start + 0.033);
      vol.gain.exponentialRampToValueAtTime(0.00001, start + length);
      bird.connect(vol).connect(side || bus);
      bird.start(start);
      bird.stop(start + length + 0.02);
    }
    songTimer = setTimeout(song, 3800 + Math.random() * 6200);
  }
  function syncAudio() {
    const play = on || listening;
    sound.setAttribute('aria-pressed', String(play));
    $('.sound-name span').textContent = play ? 'ON' : 'OFF';
    clearTimeout(muteTimer);
    clearTimeout(songTimer);
    if (!play && !context) return;
    if (!Audio) return;
    try {
      setupAudio();
      if (document.hidden) {
        context.suspend();
        return;
      }
      const now = context.currentTime;
      bus.gain.cancelScheduledValues(now);
      bus.gain.setTargetAtTime(play ? 0.55 : 0, now, play ? 0.44 : 0.1);
      if (play) {
        context.resume().catch(unavailable);
        song();
      } else muteTimer = setTimeout(() => context.suspend(), 640);
    } catch {
      unavailable();
    }
  }
  function unavailable() {
    on = listening = false;
    sound.hidden = true;
    sound.style.display = 'none';
    clearTimeout(songTimer);
    if (context) context.suspend();
    resetQuiet();
    quiet.querySelector('span').textContent = '10秒、ひと休み';
  }
  function resetQuiet() {
    clearTimeout(sessionTimer);
    listening = false;
    quiet.setAttribute('aria-pressed', 'false');
    quiet.querySelector('span').textContent = Audio ? '10秒、耳を澄ませる' : '10秒、ひと休み';
  }
  if (!Audio) unavailable();
  quiet.addEventListener('click', () => {
    if (listening) resetQuiet();
    else {
      listening = true;
      quiet.setAttribute('aria-pressed', 'true');
      quiet.querySelector('span').textContent = '途中でやめる';
      sessionTimer = setTimeout(() => {
        resetQuiet();
        quiet.querySelector('span').textContent = 'もう一度、10秒';
        syncAudio();
      }, 10000);
    }
    syncAudio();
  });
  sound.addEventListener('click', () => {
    on = !(listening || on);
    resetQuiet();
    syncAudio();
  });

  // Read one question at a time. Nothing is stored or passed to the form.
  const reflection = $('#reflection');
  const choices = $('.choices');
  const reading = $('#reading');
  const prompt = $('.inquiry h3');
  const questions = all('#reflection .list button');
  const deepen = $('.deepen');
  let selected = null;
  let current = '';
  function ask(deeper) {
    current = deeper ? selected.dataset.deeper : selected.dataset.question;
    const lines = current.split('|');
    const phrases = document.createDocumentFragment();
    for (const [i, text] of lines.entries()) {
      const line = document.createElement('span');
      line.style.animationDelay = 960 + i * 420 + 'ms';
      line.textContent = text;
      phrases.append(line);
    }
    reading.classList.toggle('deepening', deeper);
    reading.classList.toggle('unfolding', !paused);
    deepen.querySelector('span').textContent = deeper ? deepen.dataset.back : deepen.dataset.forward;
    prompt.replaceChildren(phrases);
    reflection.dispatchEvent(new Event('inquiry'));
    prompt.focus({ preventScroll: true });
    reading.scrollIntoView({ block: 'center', behavior: paused ? 'instant' : 'smooth' });
    requestPaint();
  }
  // Once the text is visible, pausing/resuming or tabbing through actions
  // must not hide it and replay the entrance.
  const settle = () => reading.classList.remove('unfolding');
  $('.afterword').addEventListener('animationend', settle);
  reading.addEventListener('focusin', (e) => {
    if (e.target !== prompt) settle();
  });
  for (const [i, button] of questions.entries()) {
    button.disabled = false;
    button.addEventListener('click', () => {
      selected = button;
      reflection.dataset.choice = i;
      const thought = button.querySelector('.thought');
      $('.reprise').replaceChildren(...thought.cloneNode(true).childNodes);
      reading.inert = false;
      reading.removeAttribute('aria-hidden');
      choices.inert = true;
      ask(false);
      choices.setAttribute('aria-hidden', 'true');
    });
  }
  deepen.addEventListener('click', () => ask(!reading.classList.contains('deepening')));
  function reselect() {
    if (!selected) return;
    settle();
    delete reflection.dataset.choice;
    reading.inert = true;
    choices.inert = false;
    choices.removeAttribute('aria-hidden');
    selected.focus({ preventScroll: true });
    reading.setAttribute('aria-hidden', 'true');
    selected.scrollIntoView({ block: 'nearest', behavior: paused ? 'instant' : 'smooth' });
    selected = null;
    requestPaint();
  }
  $('.reselect').addEventListener('click', reselect);
  const dialog = $('.postcard');
  reflection.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !dialog.open) reselect();
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => dialog.querySelector('a').removeAttribute('href'));
  const save = $('.save');
  if (!window.walkScenes?.keepsake || !dialog.showModal) save.hidden = true;
  save.addEventListener('click', async () => {
    await document.fonts.ready;
    if (selected && !dialog.open) window.walkScenes.keepsake(current, questions.indexOf(selected));
  });

  const quotes = all('.voices .step');
  let visible = 0;
  function changeQuote(delta) {
    visible = (visible + delta + quotes.length) % quotes.length;
    quotes.forEach((article, i) => article.classList.toggle('active', visible === i));
    $('.turn span').textContent = '0' + (visible + 1) + ' / 03';
    if (delta && paused) requestPaint();
    if (delta && !paused)
      quotes[visible].animate(
        [
          { opacity: 0, transform: 'translateX(' + delta * 22 + 'px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 660, easing: 'ease-out' }
      );
  }
  changeQuote(0);
  all('.turn button').forEach((b, i) => b.addEventListener('click', () => changeQuote(i ? 1 : -1)));

  // One clock for visible scenes only. Repaint paused illustrations on resize or chapter changes.
  const factories = window.walkScenes || {};
  const painters = new Map();
  const active = new Set();
  let frame = 0,
    previous = 0,
    time = 0;
  function paint(now) {
    frame = 0;
    if (document.hidden || !active.size) {
      previous = 0;
      return;
    }
    if (paused || !previous || now - previous >= 1000 / (now < movingUntil ? 64 : 32)) {
      if (!paused && previous) time += Math.min(0.066, (now - previous) / 1000);
      previous = now;
      for (const node of active) {
        try {
          painters.get(node)(time, paused);
        } catch (error) {
          active.delete(node);
          console.warn('Illustration unavailable', error);
        }
      }
    }
    if (!paused) requestPaint();
  }
  function requestPaint() {
    if (!frame && !document.hidden && active.size) frame = requestAnimationFrame(paint);
  }
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) active.add(target);
      else active.delete(target);
    }
    requestPaint();
  });
  const resize = new ResizeObserver(requestPaint);
  for (const [selector, name] of [
    ['.hero', 'forest'],
    ['.stage', 'journal'],
    ['.botanical', 'meadow'],
    ['.inner-landscape', 'interlude'],
    ['.sunset', 'dusk'],
    ['.stillness-image canvas:not(.lake)', 'pond'],
    ['.trail', 'trail'],
    ['.constellation', 'constellation'],
    ['.echo', 'echo'],
    ['.morning', 'morning'],
  ]) {
    const el = $(selector);
    if (!el || !factories[name]) continue;
    try {
      painters.set(el, factories[name](el));
      observer.observe(el);
      resize.observe(el);
    } catch (error) {
      console.warn('Illustration unavailable', error);
    }
  }
  function setPaused(value) {
    // Preserve the reader's position below the sticky walk on pause and resume.
    const before = entrance.offsetHeight;
    const offset = scrollY;
    const onPath = offset <= before - hero.offsetHeight;
    if (value) settle();
    paused = value;
    previous = 0;
    root.classList.toggle('paused', paused);
    const delta = entrance.offsetHeight - before;
    if (delta && offset) scrollTo({ top: onPath ? 0 : Math.max(0, offset + delta), behavior: 'instant' });
    measureEntrance();
    toggle.title = paused ? '動きを再生' : '動きを止める';
    toggle.setAttribute('aria-label', toggle.title);
    toggle.setAttribute('aria-pressed', String(paused));
    requestPaint();
  }
  toggle.addEventListener('click', () => setPaused(!paused));
  media.addEventListener('change', (e) => setPaused(e.matches));
  const chapters = new IntersectionObserver(
    () => {
      if (paused) requestPaint();
    },
    { threshold: [0, 0.25, 0.5, 0.75, 1] }
  );
  all('.steps article').forEach((el) => chapters.observe(el));
  const seasons = all('.seasons button');
  seasons.forEach((b, i) =>
    b.addEventListener('click', () => {
      seasons.forEach((btn) => btn.setAttribute('aria-pressed', String(b === btn)));
      hero.dataset.season = i;
      // Frame the whole grove again when a season is chosen partway in.
      if (!paused && scrollY > 0 && entrance.offsetHeight > hero.offsetHeight)
        scrollTo({ top: 0, behavior: 'smooth' });
      requestPaint();
    })
  );
  document.addEventListener('visibilitychange', () => {
    previous = 0;
    if (document.hidden && listening) resetQuiet();
    syncAudio();
    requestPaint();
  });
  root.classList.add('js');
  setPaused(paused);
})();
