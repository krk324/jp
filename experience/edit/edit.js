// 体験の文章を直すページ。
// The two films keep their words in their own index.html. This page finds those
// words, shows them in the real film as they are changed, and commits only the
// words that changed.
const REPO = 'krk324/jp', BRANCH = 'master', API = `https://api.github.com/repos/${REPO}/contents/`;
const PAGES = {
  first: {path: 'experience/index.html', url: '../', name: '一度目の体験', scenes: {
    open: '冒頭', surrender: '部屋が歪む', forms: '模様', sand: '白い砂の渦', breath: '息の円', near: 'だれかの気配', fall: '落ちていく',
    void: '「私」が消える', lives: '無数の人生', light: '白い粒の部屋', picture: 'つくりものの現実', ring: '指輪', embrace: '抱擁', ending: '結び'}},
  second: {path: 'experience/second/index.html', url: '../second/', name: '二度目の体験', scenes: {
    open: '冒頭', mask: '布団の部屋', cut: '電源が落ちる', word: 'クンナー', idle: '暇な世界', anchor: '戻るための錨', worlds: 'ずれた世界', speech: '叫び',
    silence: '無機質な場所', others: '仲間の世界', one: 'ひとつの光', ages: '長い年月', burden: 'みんなに任せる', smile: '微笑み', siren: 'サイレン',
    return: '帰ってきた部屋', ending: '結び'}}
};
const $ = id => document.getElementById(id), film = $('film'), list = $('fields'), narrow = matchMedia('(max-width: 899px)');
const store = {
  get: (k, s = localStorage) => { try { return s.getItem(k); } catch { return null; } },
  set: (k, v, s = localStorage) => { try { v == null ? s.removeItem(k) : s.setItem(k, v); } catch { /* private browsing */ } }
};
let page = 'first', source = '', fields = [], current = null, size = 'phone', busy = false, turn = 0;

/* ── 文章を取り出す・戻す ─────────────────────────── */
const plain = html => { const t = document.createElement('textarea'); t.innerHTML = html; return t.value; };
const safe = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const tidy = text => text.replace(/\r/g, '').split('\n').map(l => l.trim()).join('\n').replace(/^\n+|\n+$/g, '');

// Every piece of text, with the place in the file it came from.
function read(html) {
  const found = [], from = html.indexOf('<main'), to = html.indexOf('</main>');
  if (from < 0 || to < 0) throw Error('文章が見つかりませんでした');
  const heads = [...html.slice(from, to).matchAll(/<section\b[^>]*\bid="([^"]+)"[^>]*>/g)].map(m => ({id: m[1], at: from + m.index}));
  heads.forEach((h, i) => {
    const part = html.slice(h.at, heads[i + 1]?.at ?? to);
    let n = 0;
    for (const m of part.matchAll(/(<(h1|h2|p|a)\b([^>]*)>)([\s\S]*?)<\/\2>/g)) {
      const start = h.at + m.index + m[1].length, label = m[4].match(/^<b>[\s\S]*?<\/b>/)?.[0] ?? '';
      const body = m[4].slice(label.length), span = m[2] === 'h1' || m[2] === 'h2';
      const text = plain(span ? body.replace(/<\/span>\s*<span>/g, '\n').replace(/<\/?span>/g, '') : body.replace(/<br\s*\/?>/g, '\n'));
      const kind = /\bsay\b/.test(m[3]) ? 'say' : /\blead\b/.test(m[3]) ? 'lead' : /\bnote\b/.test(m[3]) ? 'note' : /\benter\b/.test(m[3]) ? 'enter' : m[2];
      found.push({key: `${h.id}.${n++}`, scene: h.id, kind, span, label, start, end: h.at + m.index + m[0].length - m[2].length - 3,
        text, at: m[3].match(/data-at="([\d.]+) ([\d.]+)"/)?.slice(1).map(Number)});
    }
  });
  return found;
}
const inner = (f, text) => f.label + (f.span ? text.split('\n').map(l => `<span>${safe(l)}</span>`).join('') : safe(text).replace(/\n/g, '<br>'));

function write(html, changes) {
  const now = read(html);
  let head = html.slice(0, html.indexOf('</head>')), body = html.slice(head.length);
  for (const f of now.slice().reverse()) if (changes.has(f.key)) {
    const next = changes.get(f.key), a = f.start - head.length, b = f.end - head.length;
    body = body.slice(0, a) + inner(f, next) + body.slice(b);
  }
  // The tab's title and the summary shown with a shared link repeat two of them.
  const quote = t => safe(t.replace(/\n/g, '')).replace(/"/g, '&quot;');
  for (const f of now) if (changes.has(f.key) && (f.kind === 'h1' || f.kind === 'lead') && f.text)
    head = head.split(quote(f.text)).join(quote(changes.get(f.key)));
  return head + body;
}

/* ── GitHub ────────────────────────────────────── */
const token = () => store.get('edit-key') || store.get('edit-key', sessionStorage);
const headers = () => ({Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(token() ? {Authorization: `Bearer ${token()}`} : {})});
const decode = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), c => c.charCodeAt(0)));
const encode = text => { let s = ''; for (const b of new TextEncoder().encode(text)) s += String.fromCharCode(b); return btoa(s); };
async function latest(which) {
  const r = await fetch(`${API}${PAGES[which].path}?ref=${BRANCH}&t=${Date.now()}`, {headers: headers(), cache: 'no-store'});
  if (!r.ok) throw Object.assign(Error('GitHub'), {status: r.status});
  const f = await r.json();
  return {html: decode(f.content), sha: f.sha};
}
async function fetchSource(which) {
  try { return (await latest(which)).html; } catch {
    // Without GitHub the words can still be read from the page itself.
    const r = await fetch(`${PAGES[which].url}?t=${Date.now()}`, {cache: 'no-store'});
    if (!r.ok) throw Error('読み込めませんでした');
    return r.text();
  }
}

/* ── 一覧 ─────────────────────────────────────── */
const say = (text, bad) => { $('status').textContent = text; $('status').classList.toggle('bad', !!bad); };
const changed = () => fields.filter(f => tidy(f.box.value) !== f.text);
function advice(f) {
  const lines = tidy(f.box.value).split('\n'), longest = Math.max(...lines.map(l => [...l].length));
  if (/^(h1|h2|a|enter)$/.test(f.kind) && !lines[0]) return '空にはできません。';
  if (f.kind === 'h1' && (lines.length > 2 || longest > 7)) return '題名は、7文字以内の2行までが目安です。スマホでも確かめてください。';
  if (f.kind === 'say' && !lines[0]) return 'この言葉は、画面に出なくなります。';
  if ((f.kind === 'say' || f.kind === 'lead') && longest > 21) return '1行は、20文字くらいまでが目安です。Enterで改行できます。';
  if ((f.kind === 'say' || f.kind === 'lead') && lines.length > 4) return '4行までが目安です。絵に重なっていないか確かめてください。';
  return '';
}
function mark(f) {
  const now = tidy(f.box.value), is = now !== f.text;
  f.row.classList.toggle('changed', is);
  f.old.textContent = is ? f.text || '（空）' : '';
  f.back.hidden = f.old.hidden = !is;
  f.tip.textContent = advice(f);
  f.box.rows = Math.max(1, f.box.value.split('\n').length);
}
function count() {
  const n = changed().length;
  $('publish').disabled = busy || !n; $('copy').hidden = !n;
  $('publish').textContent = n ? `${n}か所を公開する` : '公開する';
  store.set(`edit-draft-${page}`, n ? JSON.stringify(Object.fromEntries(changed().map(f => [f.key, f.box.value]))) : null);
}
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const kinds = {h1: '題名', lead: '題名の横の文', enter: '始めるボタン', h2: '結びの見出し', a: 'リンクの文字', note: '注記'};
function build() {
  const draft = JSON.parse(store.get(`edit-draft-${page}`) || '{}');
  list.replaceChildren(); current = null;
  let group = null, was = '';
  for (const f of fields) {
    if (f.scene !== was) {
      was = f.scene; const name = PAGES[page].scenes[f.scene] || f.scene;
      group = make('section', {}, make('h2', {textContent: name, id: `s-${f.scene}`})); group.setAttribute('aria-labelledby', `s-${f.scene}`);
      list.append(group);
    }
    f.box = make('textarea', {value: draft[f.key] ?? f.text, spellcheck: false});
    f.box.setAttribute('aria-label', `${PAGES[page].scenes[f.scene] || f.scene}：${kinds[f.kind] || '言葉'}`);
    f.old = make('del'); f.tip = make('p', {className: 'tip'});
    f.back = make('button', {type: 'button', textContent: '元に戻す'});
    f.see = make('button', {type: 'button', textContent: '画面で見る', className: 'see'});
    f.row = make('div', {className: `row ${f.kind}`}, ...(kinds[f.kind] ? [make('span', {className: 'kind', textContent: kinds[f.kind]})] : []),
      f.box, f.old, f.tip, make('div', {className: 'tools'}, f.see, f.back));
    f.box.addEventListener('input', () => { mark(f); count(); put(f); });
    f.box.addEventListener('focus', () => go(f));
    f.back.addEventListener('click', () => { f.box.value = f.text; mark(f); count(); put(f); f.box.focus(); });
    f.see.addEventListener('click', () => { go(f); document.body.classList.add('proofing'); fit(); $('close').focus(); });
    group.append(f.row); mark(f);
  }
  count();
}

/* ── 仕上がり ──────────────────────────────────── */
// The same elements, in the same order, in the film itself.
const inFilm = f => { const doc = film.contentDocument, [id, n] = f.key.split('.'); return doc?.getElementById(id)?.querySelectorAll('h1, h2, p, a')[n]; };
function put(f) { const e = inFilm(f); if (e) e.innerHTML = inner(f, tidy(f.box.value)); }
function go(f, now) {
  if (current !== f) { current?.row.classList.remove('here'); f.row.classList.add('here'); }
  current = f;
  const doc = film.contentDocument, el = doc?.getElementById(f.scene); if (!el) return;
  const top = el.offsetTop + (f.at ? el.offsetHeight * (f.at[0] + f.at[1]) / 2 : 0);
  film.contentWindow.scrollTo(0, top);
  if (f.scene === 'ending') inFilm(f)?.scrollIntoView({block: 'center'});
}
function fit() {
  const [w, h] = size === 'phone' ? [390, 760] : [1280, 760], box = film.parentElement;
  const k = Math.min(box.clientWidth / w, box.clientHeight / h) || .1;
  Object.assign(film.style, {width: `${w}px`, height: `${h}px`, transform: `translate(-50%, -50%) scale(${k})`});
}
film.addEventListener('load', () => {
  const doc = film.contentDocument; if (!doc?.getElementById('story')) return;
  doc.addEventListener('click', e => { if (e.target.closest('a, header button')) { e.preventDefault(); e.stopPropagation(); } }, true);
  fields.forEach(put); fit();
  if (current) go(current);
});
new ResizeObserver(fit).observe(film.parentElement);
document.querySelectorAll('[data-size]').forEach(b => b.addEventListener('click', () => {
  size = b.dataset.size; document.querySelectorAll('[data-size]').forEach(x => x.setAttribute('aria-pressed', x === b)); fit();
  setTimeout(() => current && go(current), 80);
}));
const leave = () => { document.body.classList.remove('proofing'); if (narrow.matches) current?.see.focus(); };
$('close').addEventListener('click', leave);
addEventListener('keydown', e => { if (e.key === 'Escape') leave(); });

/* ── 開く ─────────────────────────────────────── */
async function open(which) {
  const mine = ++turn; page = which; fields = []; current = null;
  document.querySelectorAll('[data-page]').forEach(b => b.setAttribute('aria-pressed', b.dataset.page === which));
  $('publish').disabled = true; $('copy').hidden = true;
  list.replaceChildren(); say('文章を読み込んでいます。');
  try {
    const html = await fetchSource(which), got = read(html); if (mine !== turn) return;
    source = html; fields = got; build();
    say(changed().length ? '前回の書きかけを開きました。' : '');
    if (film.dataset.of !== which) { film.dataset.of = which; film.src = PAGES[which].url; } else fields.forEach(put);
  } catch { if (mine === turn) say('文章を読み込めませんでした。通信を確かめて、ページを開き直してください。', true); }
}
document.querySelectorAll('[data-page]').forEach(b => b.addEventListener('click', () => { if (!busy && b.dataset.page !== page) { scrollTo(0, 0); open(b.dataset.page); } }));

/* ── 公開する ──────────────────────────────────── */
document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
const secret = () => { $('forget').hidden = !token(); };
const q = new URLSearchParams({name: 'kagakawa.com text', description: 'Edit the words of the two experiences', target_name: REPO.split('/')[0], expires_in: '365', contents: 'write'});
$('make').href = `https://github.com/settings/personal-access-tokens/new?${q}`;
function askKey(why = '') { $('wrong').textContent = why; $('token').value = ''; $('key').showModal(); }
$('use').addEventListener('click', () => {
  const t = $('token').value.trim();
  if (!/^(github_pat_|ghp_)\w{20,}$/.test(t)) { $('wrong').textContent = 'github_pat_ で始まる文字を、最後まで貼り付けてください。'; return; }
  store.set('edit-key', null); store.set('edit-key', null, sessionStorage);
  store.set('edit-key', t, $('keep').checked ? localStorage : sessionStorage);
  $('token').value = ''; $('key').close(); secret(); review();
});
$('forget').addEventListener('click', () => { store.set('edit-key', null); store.set('edit-key', null, sessionStorage); secret(); say('この端末から鍵を消しました。鍵そのものは、GitHubの設定で取り消せます。'); });
function review() {
  const bad = changed().find(f => /^(h1|h2|a|enter)$/.test(f.kind) && !tidy(f.box.value));
  if (bad) { say('空にできないところがあります。', true); bad.box.focus(); return; }
  $('changes').replaceChildren(...changed().map(f => make('div', {className: 'change'},
    make('h3', {textContent: PAGES[page].scenes[f.scene] || f.scene}), make('del', {textContent: f.text || '（空）'}), make('ins', {textContent: tidy(f.box.value) || '（出さない）'}))));
  $('confirm').showModal();
}
$('publish').addEventListener('click', () => token() ? review() : askKey());
$('yes').addEventListener('click', async () => {
  $('confirm').close(); if (busy) return;
  const which = page, edits = changed(), changes = new Map(edits.map(f => [f.key, tidy(f.box.value)]));
  const hold = on => { busy = on; list.inert = on; document.querySelectorAll('[data-page]').forEach(b => { b.disabled = on; }); count(); };
  hold(true); say('公開しています。');
  let html;
  try {
    const now = await latest(which), there = new Map(read(now.html).map(f => [f.key, f.text]));
    // Someone may have changed the same words since this page was opened.
    if (edits.some(f => there.get(f.key) !== f.text)) throw Object.assign(Error(), {status: 409});
    html = write(now.html, changes);
    const r = await fetch(API + PAGES[which].path, {method: 'PUT', headers: {...headers(), 'Content-Type': 'application/json'},
      body: JSON.stringify({message: `${PAGES[which].name}の文章を直す（${changes.size}か所）`, content: encode(html), sha: now.sha, branch: BRANCH})});
    if (!r.ok) throw Object.assign(Error(), {status: r.status});
  } catch (e) {
    hold(false);
    if (e.status === 401) { store.set('edit-key', null); store.set('edit-key', null, sessionStorage); secret(); say('公開できませんでした。書きかけは残っています。', true); askKey('この鍵は使えませんでした。期限が切れたか、取り消されています。新しい鍵を作ってください。'); }
    else if (e.status === 403 || e.status === 404) { say('公開できませんでした。書きかけは残っています。', true); askKey('この鍵では公開できませんでした。krk324/jp を選び、Contents を Read and write にした鍵を作ってください。'); }
    else if (e.status === 409 || e.status === 422) { await open(which); say('ほかで文章が変わっていたため、最新の文章を読み直しました。書きかけは残っています。内容を確かめて、もう一度公開してください。', true); }
    else say('公開できませんでした。書きかけは残っています。通信を確かめて、もう一度お試しください。', true);
    return;
  }
  source = html;
  const next = new Map(read(html).map(f => [f.key, f]));
  for (const f of fields) { Object.assign(f, {text: next.get(f.key).text}); if (changes.has(f.key)) f.box.value = f.text; mark(f); }
  hold(false); arrive(which, html);
});
async function arrive(which, html) {
  say('公開しました。サイトに出るまで、1分ほどかかります。');
  for (let i = 0; i < 40; i++) {
    await new Promise(r => setTimeout(r, 5000));
    if (source !== html) return;
    try {
      const live = await (await fetch(`${PAGES[which].url}?t=${Date.now()}`, {cache: 'no-store'})).text();
      const want = read(html), got = read(live);
      if (want.every((f, k) => got[k]?.text === f.text)) { say('サイトに出ました。前の文章が見えるときは、ページを再読み込みしてください。'); return; }
    } catch { /* try again */ }
  }
  say('公開は済んでいますが、サイトへの反映に時間がかかっています。数分後にページを開いて確かめてください。');
}
$('copy').addEventListener('click', async () => {
  const text = `${PAGES[page].name}の文章を直したい\n\n` + changed().map(f => `【${PAGES[page].scenes[f.scene] || f.scene}】\n前：\n${f.text}\n後：\n${tidy(f.box.value) || '（出さない）'}`).join('\n\n');
  try { await navigator.clipboard.writeText(text); say('コピーしました。Claudeに貼り付けて頼むこともできます。'); } catch { say('コピーできませんでした。', true); }
});

if (top === self) { secret(); open('first'); }
