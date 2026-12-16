// Jellyswipe – client
import { DemoBackend } from './demo.js';
import { t, tMsg, applyStatic, setLang, getLang, LANGS } from './i18n.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const COLORS = ['#ffb547', '#ff8fa3', '#7fd1ae', '#8ab4ff', '#d7a6ff', '#ffd36e', '#6fe0e0', '#ffa66b'];

const store = {
  get() { try { return JSON.parse(localStorage.getItem('jellyswipe') || '{}'); } catch { return {}; } },
  set(v) { try { localStorage.setItem('jellyswipe', JSON.stringify({ ...store.get(), ...v })); } catch {} },
};

const S = {
  config: null,
  code: null,
  memberId: null,
  room: null,
  queue: [],          // cards left for me
  history: [],        // for undo
  shownMatches: new Set(),
  es: null,
  providers: [],
  selProviders: new Set(),
  selGenres: new Set(),
  matchRule: 'all',
  demo: null,         // DemoBackend when running in demo mode
};

async function api(path, opts = {}) {
  if (S.demo) return S.demo.handle(path, opts).catch((e) => { e.message = tMsg(e.message); throw e; });
  const res = await fetch(path, {
    method: opts.method || 'GET',
    headers: opts.body ? { 'Content-Type': 'application/json' } : {},
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    credentials: 'same-origin',
  });
  let data = {};
  try { data = await res.json(); } catch {}
  if (!res.ok) {
    const err = new Error(tMsg(data.error) || t('Error {status}', { status: res.status }));
    err.status = res.status;
    throw err;
  }
  return data;
}

function show(id) {
  for (const v of document.querySelectorAll('.view')) v.hidden = v.id !== id;
}
function toast(msg, ms = 2200) {
  const el = $('#toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (el.hidden = true), ms);
}
const myName = () => ($('#name').value.trim() || store.get().name || '').slice(0, 24);

// ---------- Start ----------
async function init() {
  $('#name').value = store.get().name || '';
  const params = new URLSearchParams(location.search);
  // Static hosting (e.g. GitHub Pages) or ?demo → run the in-browser demo
  if (params.has('demo') || location.hostname.endsWith('github.io')) return startDemo();
  try {
    S.config = await api('api/config');
  } catch {
    show('view-login');
    $('#login-form').hidden = true;
    $('#login-lead').textContent = t('Cannot reach the Jellyswipe server.');
    return;
  }
  if (S.config.demo) return startDemo();
  if (S.config.authRequired && !S.config.authed) return show('view-login');
  goHome();
}

// ---------- Demo mode ----------
async function startDemo() {
  S.demo = new DemoBackend(getLang());
  S.config = await api('api/config');
  document.body.classList.add('demo');
  $('#demo-bar').hidden = false;
  if (!$('#name').value) $('#name').value = t('You');
  history.replaceState(null, '', location.pathname + '?demo');
  show('view-home');
  $('#btn-resume').hidden = true;
}
$('#btn-demo').addEventListener('click', startDemo);
$('#demo-exit').addEventListener('click', () => {
  if (location.hostname.endsWith('github.io')) return toast(t('This is the hosted demo – install Jellyswipe to use your own library.'), 3500);
  location.href = location.pathname;
});
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href="#demo"]');
  if (!a) return;
  e.preventDefault();
  toast(t('In the real app this opens the title on your server or streaming service.'), 3500);
});

function goHome() {
  const params = new URLSearchParams(location.search);
  const invite = params.get('room');
  const saved = store.get();
  if (invite) {
    $('#join-code').value = invite.toUpperCase();
    history.replaceState(null, '', location.pathname);
    if (saved.room?.code === invite.toUpperCase()) return enterRoom(saved.room.code, saved.room.memberId);
    show('view-home');
    if (!myName()) $('#name').focus();
    else $('#join-form').requestSubmit();
    return;
  }
  if (saved.room) {
    const b = $('#btn-resume');
    b.hidden = false;
    b.textContent = t('Continue in room {code}', { code: saved.room.code });
  }
  show('view-home');
}

$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('#login-error').textContent = '';
  try {
    await api('api/login', { method: 'POST', body: { password: $('#login-pw').value } });
    S.config = await api('api/config');
    goHome();
  } catch (err) {
    $('#login-error').textContent = err.message;
  }
});

$('#name').addEventListener('change', () => store.set({ name: myName() }));

$('#btn-resume').addEventListener('click', () => {
  const r = store.get().room;
  if (r) enterRoom(r.code, r.memberId);
});

$('#join-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const code = $('#join-code').value.trim().toUpperCase();
  $('#home-error').textContent = '';
  if (!code) return ($('#home-error').textContent = t('Enter a room code.'));
  if (!myName()) { $('#home-error').textContent = t('Enter your name first.'); return $('#name').focus(); }
  store.set({ name: myName() });
  try {
    const saved = store.get().room;
    const r = await api(`api/rooms/${code}/join`, {
      method: 'POST',
      body: { name: myName(), memberId: saved?.code === code ? saved.memberId : undefined },
    });
    enterRoom(r.code, r.memberId);
  } catch (err) {
    $('#home-error').textContent = err.message;
  }
});

// ---------- Create room ----------
$('#btn-new').addEventListener('click', () => {
  if (!myName()) { $('#home-error').textContent = t('Enter your name first.'); return $('#name').focus(); }
  store.set({ name: myName() });
  openCreate();
});
document.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', () => show('view-home')));

async function openCreate() {
  show('view-create');
  const c = S.config;
  $('#src-jellyfin').hidden = !c.jellyfin;
  $('#hide-watched-row').hidden = !c.hideWatchedAvailable;
  $('#src-stream').hidden = !c.tmdb;
  $('#region-label').textContent = c.region ? `(${c.region})` : '';
  if (c.genres?.length && !$('#genres').children.length) {
    $('#genre-set').hidden = false;
    $('#genres').innerHTML = c.genres.map((g) => `<button type="button" class="chip" data-genre="${esc(g)}">${esc(g)}</button>`).join('');
  }
  const saved = store.get().lastSettings;
  if (saved) {
    S.selProviders = new Set(saved.providers || []);
    S.matchRule = saved.matchRule || 'all';
    document.querySelectorAll('#types .chip').forEach((b) => b.classList.toggle('on', saved.types?.includes(b.dataset.type)));
    if (c.jellyfin) $('#use-jellyfin').checked = saved.jellyfin !== false;
    document.querySelectorAll('#match-rule button').forEach((b) => b.classList.toggle('on', b.dataset.rule === S.matchRule));
  }
  if (c.tmdb && !S.providers.length) {
    try {
      S.providers = (await api('api/providers')).providers;
      renderProviders(false);
    } catch (err) {
      $('#providers').innerHTML = `<p class="error">${esc(err.message)}</p>`;
    }
  }
}

function renderProviders(all) {
  // Show selected + the 15 most popular; the rest behind "Show more"
  const top = S.providers.filter((p, i) => all || i < 15 || S.selProviders.has(p.id));
  $('#providers').innerHTML = top.map((p) => `
    <button type="button" class="prov ${S.selProviders.has(p.id) ? 'on' : ''}" data-pid="${p.id}">
      ${p.logo ? `<img src="${esc(p.logo)}" alt="" loading="lazy" onerror="this.outerHTML='<span class=ph>${esc(p.name[0])}</span>'">` : `<span class="ph">${esc(p.name[0])}</span>`}
      <span>${esc(p.name)}</span>
    </button>`).join('');
  $('#more-providers').hidden = all || S.providers.length <= top.length;
}
$('#more-providers').addEventListener('click', () => renderProviders(true));
$('#providers').addEventListener('click', (e) => {
  const b = e.target.closest('.prov');
  if (!b) return;
  const id = Number(b.dataset.pid);
  S.selProviders.has(id) ? S.selProviders.delete(id) : S.selProviders.add(id);
  b.classList.toggle('on');
});
$('#types').addEventListener('click', (e) => {
  const b = e.target.closest('.chip');
  if (!b) return;
  b.classList.toggle('on');
  if (!document.querySelector('#types .chip.on')) b.classList.add('on');
});
$('#genres').addEventListener('click', (e) => {
  const b = e.target.closest('.chip');
  if (!b) return;
  b.classList.toggle('on');
  const g = b.dataset.genre;
  S.selGenres.has(g) ? S.selGenres.delete(g) : S.selGenres.add(g);
});
$('#match-rule').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  S.matchRule = b.dataset.rule;
  document.querySelectorAll('#match-rule button').forEach((x) => x.classList.toggle('on', x === b));
});

$('#btn-create').addEventListener('click', async () => {
  const settings = {
    types: [...document.querySelectorAll('#types .chip.on')].map((b) => b.dataset.type),
    jellyfin: S.config.jellyfin && $('#use-jellyfin').checked,
    hideWatched: $('#hide-watched').checked,
    providers: [...S.selProviders],
    genres: [...S.selGenres],
    matchRule: S.matchRule,
  };
  $('#create-error').textContent = '';
  if (!settings.jellyfin && !settings.providers.length) {
    return ($('#create-error').textContent = t('Pick Jellyfin and/or at least one streaming service.'));
  }
  store.set({ lastSettings: settings });
  const btn = $('#btn-create');
  btn.disabled = true;
  btn.textContent = t('Fetching titles…');
  try {
    const r = await api('api/rooms', { method: 'POST', body: { name: myName(), settings } });
    await enterRoom(r.code, r.memberId);
    shareRoom(true);
  } catch (err) {
    $('#create-error').textContent = err.message;
  } finally {
    btn.disabled = false;
    btn.textContent = t('Create room');
  }
});

// ---------- Room ----------
async function enterRoom(code, memberId) {
  S.code = code;
  S.memberId = memberId;
  if (!S.demo) store.set({ room: { code, memberId } });
  show('view-swipe');
  $('#room-code').textContent = code;
  $('#deck-loading').hidden = false;
  $('#deck-empty').hidden = true;
  document.querySelectorAll('#deck .card').forEach((c) => c.remove());
  try {
    S.room = await api(`api/rooms/${code}?member=${memberId}`);
  } catch (err) {
    if (!S.demo) store.set({ room: null });
    $('#btn-resume').hidden = true;
    show('view-home');
    $('#home-error').textContent = err.message;
    return;
  }
  $('#deck-loading').hidden = true;
  for (const m of S.room.matches) S.shownMatches.add(m.key);
  S.queue = S.room.items.filter((it) => !S.room.mySwipes[it.key]);
  S.history = [];
  $('#btn-undo').disabled = true;
  if (S.room.errors?.length) toast(S.room.errors[0], 5000);
  renderMembers();
  renderMatchCount();
  renderDeck();
  connectEvents();
}

const live = {
  members(list) {
    const old = S.room.members.length;
    S.room.members = list.map((m) => ({ ...m, me: m.id === S.memberId }));
    if (S.room.members.length > old) {
      const newest = S.room.members[S.room.members.length - 1];
      if (newest.id !== S.memberId) toast(t('{name} joined the room!', { name: newest.name }));
    }
    renderMembers();
  },
  progress(p) {
    for (const m of S.room.members) if (p[m.id] != null) m.swiped = p[m.id];
    renderMembers();
  },
  match: (m) => onMatch(m),
};

function connectEvents() {
  S.es?.close();
  if (S.demo) return S.demo.connect(live);
  const es = new EventSource(`api/rooms/${S.code}/events?member=${S.memberId}`);
  S.es = es;
  for (const ev of ['members', 'progress', 'match']) es.addEventListener(ev, (e) => live[ev](JSON.parse(e.data)));
}
// Refresh state when the app returns to the foreground (mobile browsers drop SSE in the background)
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState !== 'visible' || !S.code || $('#view-swipe').hidden && $('#view-matches').hidden) return;
  try {
    const r = await api(`api/rooms/${S.code}?member=${S.memberId}`);
    S.room.members = r.members;
    for (const m of r.matches) if (!S.room.matches.some((x) => x.key === m.key)) onMatch(m);
    renderMembers();
    if (S.es?.readyState === 2) connectEvents();
  } catch {}
});

function renderMembers() {
  const total = S.room.deckSize;
  const html = S.room.members.map((m, i) => `
    <span class="member">
      <span class="av" style="background:${COLORS[i % COLORS.length]}">${esc(m.name[0]?.toUpperCase() || '?')}</span>
      ${esc(m.me ? t('You') : m.name)} <span class="cnt">${m.swiped}/${total}</span>
    </span>`).join('');
  $('#members').innerHTML = html + (S.room.members.length < 2 ? '<span class="member waiting">' + t('Waiting for company… share the room code') + '</span>' : '');
}
function renderMatchCount() {
  const n = S.room.matches.length;
  $('#match-count').hidden = !n;
  $('#match-count').textContent = n;
}

const typeLabel = (type) => (type === 'tv' ? t('Series') : t('Movie'));
function metaHtml(it) {
  const bits = [typeLabel(it.type)];
  if (it.year) bits.push(it.year);
  if (it.runtime) bits.push(`${it.runtime} min`);
  if (it.rating) bits.push(`<span class="star">★</span> ${it.rating}`);
  return bits.map((b) => `<span>${b}</span>`).join('');
}
function srcHtml(it) {
  return it.sources.map((s) => s.kind === 'jellyfin'
    ? `<span class="src jf">${t('On your server')}</span>`
    : `<span class="src">${s.logo ? `<img src="${esc(s.logo)}" alt="">` : ''}${esc(s.name)}</span>`).join('');
}

function makeCard(it) {
  const el = document.createElement('div');
  el.className = 'card';
  el.dataset.key = it.key;
  if (it.poster) el.style.backgroundImage = `url("${it.poster}")`;
  el.innerHTML = `
    ${it.poster ? '' : '<div class="noposter">🎬</div>'}
    <div class="shade"></div>
    <div class="stamp like">${t('YES!')}</div>
    <div class="stamp nope">${t('NOPE')}</div>
    <div class="info">
      <h3>${esc(it.title)}</h3>
      <div class="meta">${metaHtml(it)}</div>
      <div class="srcs">${srcHtml(it)}</div>
      <p class="overview">${esc(it.overview || t('No description.'))}</p>
      ${it.genres?.length ? `<div class="genres">${esc(it.genres.join(' · '))}</div>` : ''}
    </div>`;
  return el;
}

function renderDeck() {
  const deck = $('#deck');
  const existing = [...deck.querySelectorAll('.card')];
  const want = S.queue.slice(0, 3).map((x) => x.key);
  for (const c of existing) if (!want.includes(c.dataset.key) && !c.classList.contains('gone')) c.remove();
  S.queue.slice(0, 3).forEach((it, i) => {
    let el = deck.querySelector(`.card[data-key="${CSS.escape(it.key)}"]:not(.gone)`);
    if (!el) {
      el = makeCard(it);
      deck.insertBefore(el, deck.firstChild); // new cards go to the bottom
    }
    el.classList.toggle('behind', i === 1);
    el.classList.toggle('behind2', i === 2);
    el.style.zIndex = 10 - i;
    if (i === 0) { el.style.transform = ''; attachDrag(el); }
  });
  // preload upcoming posters
  for (const it of S.queue.slice(3, 8)) if (it.poster) new Image().src = it.poster;
  $('#deck-empty').hidden = S.queue.length > 0;
  $('#btn-like').disabled = $('#btn-nope').disabled = $('#btn-info').disabled = !S.queue.length;
}

function topCard() {
  return $('#deck').querySelector('.card:not(.gone):not(.behind):not(.behind2)');
}

function attachDrag(el) {
  if (el._drag) return;
  el._drag = true;
  let sx = 0, sy = 0, dx = 0, dy = 0, t0 = 0, active = false, moved = false;
  const like = el.querySelector('.stamp.like');
  const nope = el.querySelector('.stamp.nope');
  el.addEventListener('pointerdown', (e) => {
    if (el !== topCard() || e.target.closest('.overview')) return;
    active = true; moved = false;
    sx = e.clientX; sy = e.clientY; dx = dy = 0; t0 = performance.now();
    el.setPointerCapture(e.pointerId);
    el.classList.add('dragging');
  });
  el.addEventListener('pointermove', (e) => {
    if (!active) return;
    dx = e.clientX - sx; dy = e.clientY - sy;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) moved = true;
    el.style.transform = `translate(${dx}px, ${dy * 0.4}px) rotate(${dx / 18}deg)`;
    like.style.opacity = Math.max(0, Math.min(1, dx / 90));
    nope.style.opacity = Math.max(0, Math.min(1, -dx / 90));
  });
  const end = () => {
    if (!active) return;
    active = false;
    el.classList.remove('dragging');
    const v = Math.abs(dx) / Math.max(1, performance.now() - t0);
    if (Math.abs(dx) > 110 || (Math.abs(dx) > 40 && v > 0.6)) {
      swipe(dx > 0 ? 'R' : 'L');
    } else {
      el.style.transform = '';
      like.style.opacity = nope.style.opacity = 0;
      if (!moved) el.classList.toggle('expanded');
    }
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}

async function swipe(dir) {
  const el = topCard();
  const it = S.queue[0];
  if (!el || !it) return;
  el.classList.add('gone');
  el.classList.remove('dragging');
  el.querySelector(dir === 'R' ? '.stamp.like' : '.stamp.nope').style.opacity = 1;
  const x = (dir === 'R' ? 1 : -1) * (window.innerWidth + 200);
  el.style.transition = 'transform .35s ease-in';
  el.style.transform = `translate(${x}px, 40px) rotate(${dir === 'R' ? 30 : -30}deg)`;
  setTimeout(() => el.remove(), 400);
  S.queue.shift();
  S.history.push(it);
  $('#btn-undo').disabled = false;
  const me = S.room.members.find((m) => m.id === S.memberId);
  if (me) me.swiped++;
  renderDeck();
  renderMembers();
  if (navigator.vibrate) navigator.vibrate(dir === 'R' ? 12 : 6);
  try {
    const r = await api(`api/rooms/${S.code}/swipe?member=${S.memberId}`, { method: 'POST', body: { key: it.key, dir } });
    if (r.match) onMatch(r.match);
  } catch (err) {
    toast(t('Could not save swipe: ') + err.message);
    S.queue.unshift(it);
    S.history.pop();
    renderDeck();
  }
}

$('#btn-like').addEventListener('click', () => swipe('R'));
$('#btn-nope').addEventListener('click', () => swipe('L'));
$('#btn-info').addEventListener('click', () => topCard()?.classList.toggle('expanded'));
$('#btn-undo').addEventListener('click', async () => {
  const it = S.history.pop();
  if (!it) return;
  $('#btn-undo').disabled = !S.history.length;
  S.queue.unshift(it);
  const me = S.room.members.find((m) => m.id === S.memberId);
  if (me) me.swiped = Math.max(0, me.swiped - 1);
  renderDeck();
  renderMembers();
  api(`api/rooms/${S.code}/undo?member=${S.memberId}`, { method: 'POST', body: { key: it.key } }).catch(() => {});
});
document.addEventListener('keydown', (e) => {
  if ($('#view-swipe').hidden || !$('#match-overlay').hidden) return;
  if (e.key === 'ArrowRight') swipe('R');
  if (e.key === 'ArrowLeft') swipe('L');
  if (e.key === 'ArrowUp' || e.key === ' ') { e.preventDefault(); topCard()?.classList.toggle('expanded'); }
});

// ---------- Matches ----------
function onMatch(m) {
  if (!S.room.matches.some((x) => x.key === m.key)) S.room.matches.unshift(m);
  renderMatchCount();
  if (!$('#view-matches').hidden) renderMatches();
  if (S.shownMatches.has(m.key)) return;
  S.shownMatches.add(m.key);
  const it = m.item;
  $('#mo-poster').style.backgroundImage = it.poster ? `url("${it.poster}")` : '';
  $('#mo-title').textContent = it.title + (it.year ? ` (${it.year})` : '');
  $('#mo-by').textContent = m.by?.length ? t('Liked by {names}', { names: m.by.join(' & ') }) : '';
  $('#mo-sources').innerHTML = linksHtml(it, true);
  $('#match-overlay').hidden = false;
  if (navigator.vibrate) navigator.vibrate([30, 60, 30, 60, 80]);
}
$('#mo-close').addEventListener('click', () => ($('#match-overlay').hidden = true));

function linksHtml(it, big) {
  return it.sources.map((s) => {
    const label = s.kind === 'jellyfin' ? t('Play on Jellyfin') : t('Watch on {service}', { service: esc(s.name) });
    const img = s.logo ? `<img src="${esc(s.logo)}" alt="">` : '';
    return big
      ? `<a href="${esc(s.url)}" target="_blank" rel="noopener"><span class="btn ${s.kind === 'jellyfin' ? 'primary' : ''}">${img}${label}</span></a>`
      : `<a class="${s.kind === 'jellyfin' ? 'jf' : ''}" href="${esc(s.url)}" target="_blank" rel="noopener">${img}${label}</a>`;
  }).join('');
}

function renderMatches() {
  const list = S.room.matches;
  $('#no-matches').hidden = list.length > 0;
  $('#match-list').innerHTML = list.map(({ item: it }) => `
    <li class="mi">
      <div class="thumb" style="${it.poster ? `background-image:url('${esc(it.poster)}')` : ''}"></div>
      <div>
        <h4>${esc(it.title)}</h4>
        <div class="meta">${metaHtml(it)}</div>
        <div class="links">${linksHtml(it, false)}</div>
      </div>
    </li>`).join('');
}
const openMatches = () => { renderMatches(); show('view-matches'); };
$('#btn-matches').addEventListener('click', openMatches);
$('#btn-empty-matches').addEventListener('click', openMatches);
$('#btn-matches-back').addEventListener('click', () => show('view-swipe'));

// ---------- Share / leave ----------
async function shareRoom(auto) {
  if (S.demo) return toast(t(auto ? 'Demo room created – Robin will join in a moment' : 'In the real app this shares an invite link.'), 3000);
  const url = `${location.origin}${location.pathname}?room=${S.code}`;
  const text = t('Swipe with me on Jellyswipe! Room code: {code}', { code: S.code });
  if (navigator.share && !auto) {
    try { return await navigator.share({ title: 'Jellyswipe', text, url }); } catch { return; }
  }
  try {
    await navigator.clipboard.writeText(url);
    toast(auto ? t('Room {code} created – link copied', { code: S.code }) : t('Link copied'));
  } catch {
    toast(t('Room code: {code}', { code: S.code }), 4000);
  }
}
$('#btn-share').addEventListener('click', () => shareRoom(false));
$('#btn-leave').addEventListener('click', () => {
  S.es?.close();
  S.demo?.stop();
  if (S.demo) { S.code = null; return show('view-home'); }
  S.code = null;
  const r = store.get().room;
  if (r) { $('#btn-resume').hidden = false; $('#btn-resume').textContent = t('Continue in room {code}', { code: r.code }); }
  show('view-home');
});

// ---------- Language ----------
function renderLangToggle() {
  const other = Object.keys(LANGS).find((l) => l !== getLang());
  for (const b of document.querySelectorAll('[data-lang-toggle]')) {
    b.textContent = '🌐 ' + LANGS[other];
    b.onclick = () => {
      setLang(other);
      renderLangToggle();
      const r = store.get().room;
      if (r && !S.demo) $('#btn-resume').textContent = t('Continue in room {code}', { code: r.code });
      if (S.demo) {
        S.demo.lang = getLang();
        $('#genres').innerHTML = '';
        S.selGenres.clear();
        api('api/config').then((c) => (S.config = c));
      }
    };
  }
}
applyStatic();
renderLangToggle();

init();
