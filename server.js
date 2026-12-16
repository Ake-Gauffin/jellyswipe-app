// Jellyswipe – swipe through movies and shows together, match on what you all like.
// Pulls titles from your Jellyfin server and (optionally) streaming services via TMDB/JustWatch.
// Zero npm dependencies: requires Node 20+.

import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ---------- Configuration ----------
const env = (k, d = '') => (process.env[k] ?? d).toString().trim();
const CFG = {
  port: Number(env('PORT', '8080')),
  password: env('APP_PASSWORD'),
  jfUrl: env('JELLYFIN_URL').replace(/\/+$/, ''),
  jfKey: env('JELLYFIN_API_KEY'),
  jfPublic: (env('JELLYFIN_PUBLIC_URL') || env('JELLYFIN_URL')).replace(/\/+$/, ''),
  jfUser: env('JELLYFIN_USER'),
  tmdbKey: env('TMDB_API_KEY'),
  tmdbBase: env('TMDB_BASE', 'https://api.themoviedb.org/3').replace(/\/+$/, ''),
  region: env('REGION', 'US').toUpperCase(),
  language: env('LANGUAGE', 'en-US'),
  dataDir: env('DATA_DIR', path.join(__dirname, 'data')),
  tmdbPages: Number(env('TMDB_PAGES_PER_SERVICE', '3')),
  roomTtlDays: Number(env('ROOM_TTL_DAYS', '30')),
  demo: /^(1|true|yes)$/i.test(env('DEMO_MODE')),
};
const HAS_JF = Boolean(CFG.jfUrl && CFG.jfKey);
const HAS_TMDB = Boolean(CFG.tmdbKey);
const TMDB_IMG = 'https://image.tmdb.org/t/p';

// ---------- Helpers ----------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rid = (n = 16) => crypto.randomBytes(n).toString('base64url');
const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const roomCode = () =>
  Array.from(crypto.randomBytes(5), (b) => ROOM_ALPHABET[b % ROOM_ALPHABET.length]).join('');

function seededShuffle(arr, seed) {
  // mulberry32
  let a = 0;
  for (const ch of seed) a = (a * 31 + ch.charCodeAt(0)) | 0;
  const rnd = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

async function fetchJson(url, opts = {}, retries = 2) {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, { ...opts, signal: AbortSignal.timeout(20000) });
      if (res.status === 429 && attempt < retries) { await sleep(1000 * (attempt + 1)); continue; }
      if (!res.ok) {
        const body = await res.text().catch(() => '');
        throw new Error(`${res.status} ${res.statusText} – ${url.split('?')[0]} ${body.slice(0, 200)}`);
      }
      return await res.json();
    } catch (e) {
      if (attempt >= retries || /^\d{3} /.test(e.message)) throw e;
      await sleep(500 * (attempt + 1));
    }
  }
}

// ---------- Jellyfin ----------
const jfHeaders = () => ({
  Authorization: `MediaBrowser Client="Jellyswipe", Device="Server", DeviceId="jellyswipe", Version="1.0.0", Token="${CFG.jfKey}"`,
  'X-Emby-Token': CFG.jfKey,
  Accept: 'application/json',
});
let jfUserIdCache = null;
async function jfUserId() {
  if (!CFG.jfUser) return null;
  if (jfUserIdCache) return jfUserIdCache;
  const users = await fetchJson(`${CFG.jfUrl}/Users`, { headers: jfHeaders() });
  const u = users.find((x) => x.Name.toLowerCase() === CFG.jfUser.toLowerCase());
  if (!u) throw new Error(`No Jellyfin user named "${CFG.jfUser}" was found`);
  return (jfUserIdCache = u.Id);
}

async function fetchJellyfin({ types, hideWatched }) {
  const want = [];
  if (types.includes('movie')) want.push('Movie');
  if (types.includes('tv')) want.push('Series');
  if (!want.length) return [];
  const params = new URLSearchParams({
    Recursive: 'true',
    IncludeItemTypes: want.join(','),
    Fields: 'Overview,Genres,ProviderIds,ProductionYear,CommunityRating,RunTimeTicks,OfficialRating',
    EnableImageTypes: 'Primary',
    ImageTypeLimit: '1',
    Limit: '5000',
  });
  const userId = await jfUserId().catch((e) => { console.warn(e.message); return null; });
  if (userId) {
    params.set('userId', userId);
    if (hideWatched) params.set('IsPlayed', 'false');
  }
  let data;
  try {
    data = await fetchJson(`${CFG.jfUrl}/Items?${params}`, { headers: jfHeaders() });
  } catch (e) {
    // Older Jellyfin versions require /Users/{id}/Items
    const users = await fetchJson(`${CFG.jfUrl}/Users`, { headers: jfHeaders() });
    const uid = userId || users[0]?.Id;
    if (!uid) throw e;
    data = await fetchJson(`${CFG.jfUrl}/Users/${uid}/Items?${params}`, { headers: jfHeaders() });
  }
  return (data.Items || []).map((it) => {
    const type = it.Type === 'Series' ? 'tv' : 'movie';
    const tmdbId = it.ProviderIds?.Tmdb || it.ProviderIds?.tmdb || null;
    return {
      key: tmdbId ? `${type}:${tmdbId}` : `jf:${it.Id}`,
      type,
      title: it.Name,
      year: it.ProductionYear || null,
      overview: it.Overview || '',
      rating: it.CommunityRating ? Math.round(it.CommunityRating * 10) / 10 : null,
      genres: it.Genres || [],
      runtime: it.RunTimeTicks ? Math.round(it.RunTimeTicks / 600000000) : null,
      poster: it.ImageTags?.Primary ? `/api/img/jf/${it.Id}?tag=${it.ImageTags.Primary}` : null,
      tmdbId: tmdbId ? Number(tmdbId) : null,
      sources: [{
        kind: 'jellyfin',
        name: 'Jellyfin',
        url: `${CFG.jfPublic}/web/#/details?id=${it.Id}${it.ServerId ? `&serverId=${it.ServerId}` : ''}`,
      }],
    };
  });
}

// ---------- TMDB / JustWatch ----------
const tmdbHeaders = () =>
  CFG.tmdbKey.startsWith('eyJ') ? { Authorization: `Bearer ${CFG.tmdbKey}`, Accept: 'application/json' } : { Accept: 'application/json' };
function tmdbUrl(p, params = {}) {
  const q = new URLSearchParams(params);
  if (!CFG.tmdbKey.startsWith('eyJ')) q.set('api_key', CFG.tmdbKey);
  return `${CFG.tmdbBase}${p}?${q}`;
}
const tmdb = (p, params) => fetchJson(tmdbUrl(p, params), { headers: tmdbHeaders() });

const cache = new Map();
async function cached(key, ttlMs, fn) {
  const hit = cache.get(key);
  if (hit && hit.exp > Date.now()) return hit.val;
  const val = await fn();
  cache.set(key, { val, exp: Date.now() + ttlMs });
  return val;
}

async function genreMap() {
  return cached('genres', 24 * 3600e3, async () => {
    const [m, t] = await Promise.all([
      tmdb('/genre/movie/list', { language: CFG.language }),
      tmdb('/genre/tv/list', { language: CFG.language }),
    ]);
    const map = {};
    for (const g of [...m.genres, ...t.genres]) map[g.id] = g.name;
    return map;
  });
}

async function providerList() {
  return cached('providers', 24 * 3600e3, async () => {
    const [m, t] = await Promise.all([
      tmdb('/watch/providers/movie', { watch_region: CFG.region, language: CFG.language }),
      tmdb('/watch/providers/tv', { watch_region: CFG.region, language: CFG.language }),
    ]);
    const byId = new Map();
    for (const p of [...m.results, ...t.results]) {
      const prio = p.display_priorities?.[CFG.region] ?? p.display_priority ?? 999;
      const prev = byId.get(p.provider_id);
      if (!prev || prio < prev.priority) {
        byId.set(p.provider_id, {
          id: p.provider_id,
          name: p.provider_name,
          logo: p.logo_path ? `${TMDB_IMG}/w92${p.logo_path}` : null,
          priority: prio,
        });
      }
    }
    return [...byId.values()].sort((a, b) => a.priority - b.priority);
  });
}

async function fetchTmdbForProviders({ types, providers }) {
  if (!HAS_TMDB || !providers.length) return [];
  const [genres, plist] = await Promise.all([genreMap(), providerList()]);
  const pmeta = new Map(plist.map((p) => [p.id, p]));
  const out = new Map();
  const jobs = [];
  for (const pid of providers) {
    for (const type of types) {
      for (let page = 1; page <= CFG.tmdbPages; page++) {
        jobs.push({ pid, type, page });
      }
    }
  }
  // At most 6 concurrent requests
  let i = 0;
  const worker = async () => {
    while (i < jobs.length) {
      const { pid, type, page } = jobs[i++];
      let data;
      try {
        data = await tmdb(`/discover/${type}`, {
          language: CFG.language,
          watch_region: CFG.region,
          with_watch_providers: String(pid),
          with_watch_monetization_types: 'flatrate|free|ads',
          sort_by: 'popularity.desc',
          'vote_count.gte': '50',
          page: String(page),
        });
      } catch (e) {
        console.warn('TMDB-fel:', e.message);
        continue;
      }
      for (const r of data.results || []) {
        const key = `${type}:${r.id}`;
        let item = out.get(key);
        if (!item) {
          item = {
            key,
            type,
            title: r.title || r.name,
            year: Number((r.release_date || r.first_air_date || '').slice(0, 4)) || null,
            overview: r.overview || '',
            rating: r.vote_average ? Math.round(r.vote_average * 10) / 10 : null,
            genres: (r.genre_ids || []).map((g) => genres[g]).filter(Boolean),
            runtime: null,
            poster: r.poster_path ? `${TMDB_IMG}/w500${r.poster_path}` : null,
            tmdbId: r.id,
            sources: [],
          };
          out.set(key, item);
        }
        const meta = pmeta.get(pid);
        if (!item.sources.some((s) => s.providerId === pid)) {
          item.sources.push({
            kind: 'stream',
            providerId: pid,
            name: meta?.name || `Service ${pid}`,
            logo: meta?.logo || null,
            url: `https://www.themoviedb.org/${type}/${r.id}/watch?locale=${CFG.region}`,
          });
        }
      }
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  return [...out.values()];
}

async function buildDeck(settings, seed) {
  const items = new Map();
  const errors = [];
  if (settings.jellyfin && HAS_JF) {
    try {
      for (const it of await fetchJellyfin(settings)) items.set(it.key, it);
    } catch (e) {
      console.error('Jellyfin-fel:', e.message);
      errors.push('Could not fetch from Jellyfin: ' + e.message);
    }
  }
  try {
    for (const it of await fetchTmdbForProviders(settings)) {
      const existing = items.get(it.key);
      if (existing) {
        // Already on Jellyfin: add streaming sources, fill in missing metadata
        for (const s of it.sources) existing.sources.push(s);
        if (!existing.poster) existing.poster = it.poster;
        if (!existing.overview) existing.overview = it.overview;
      } else {
        items.set(it.key, it);
      }
    }
  } catch (e) {
    console.error('TMDB-fel:', e.message);
    errors.push('Could not fetch from streaming services: ' + e.message);
  }
  let list = [...items.values()];
  if (settings.genres?.length) {
    const wanted = new Set(settings.genres.map((g) => g.toLowerCase()));
    list = list.filter((it) => it.genres.some((g) => wanted.has(g.toLowerCase())));
  }
  list = seededShuffle(list, seed);
  // With both sources: interleave so your own library isn't drowned out by streaming titles
  if (settings.jellyfin && settings.providers.length) {
    const own = list.filter((x) => x.sources.some((s) => s.kind === 'jellyfin'));
    const other = list.filter((x) => !x.sources.some((s) => s.kind === 'jellyfin'));
    const mixed = [];
    while (own.length || other.length) {
      if (own.length) mixed.push(own.shift());
      if (other.length) mixed.push(other.shift());
    }
    list = mixed;
  }
  const max = Math.max(20, Math.min(Number(settings.maxCards) || 300, 2000));
  return { list: list.slice(0, max), errors };
}

// ---------- Rooms & storage ----------
const rooms = new Map();
const sessions = new Set();
const ROOMS_FILE = () => path.join(CFG.dataDir, 'rooms.json');
const SESS_FILE = () => path.join(CFG.dataDir, 'sessions.json');

async function load() {
  await fsp.mkdir(CFG.dataDir, { recursive: true });
  try {
    const raw = JSON.parse(await fsp.readFile(ROOMS_FILE(), 'utf8'));
    for (const r of raw) rooms.set(r.code, r);
  } catch {}
  try {
    for (const s of JSON.parse(await fsp.readFile(SESS_FILE(), 'utf8'))) sessions.add(s);
  } catch {}
  prune();
}
let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try {
      const tmp = ROOMS_FILE() + '.tmp';
      await fsp.writeFile(tmp, JSON.stringify([...rooms.values()]));
      await fsp.rename(tmp, ROOMS_FILE());
      await fsp.writeFile(SESS_FILE(), JSON.stringify([...sessions].slice(-500)));
    } catch (e) {
      console.error('Could not save:', e.message);
    }
  }, 300);
}
function prune() {
  const cutoff = Date.now() - CFG.roomTtlDays * 864e5;
  for (const [code, r] of rooms) if ((r.lastActive || r.createdAt) < cutoff) rooms.delete(code);
}
setInterval(() => { prune(); save(); }, 6 * 3600e3).unref();

function publicRoom(room, memberId) {
  const members = Object.entries(room.members).map(([id, m]) => ({
    id,
    name: m.name,
    swiped: Object.keys(room.swipes[id] || {}).length,
    me: id === memberId,
  }));
  return {
    code: room.code,
    settings: room.settings,
    members,
    deckSize: room.deck.length,
    items: room.deck.map((k) => room.items[k]),
    mySwipes: room.swipes[memberId] || {},
    matches: room.matches.map((m) => ({ ...m, item: room.items[m.key] })),
    errors: room.errors || [],
  };
}

function checkMatch(room, key) {
  if (room.matches.some((m) => m.key === key)) return null;
  const ids = Object.keys(room.members);
  if (ids.length < 2) return null;
  const likers = ids.filter((id) => room.swipes[id]?.[key] === 'R');
  const need = room.settings.matchRule === 'two' ? 2 : ids.length;
  if (likers.length >= need) {
    const m = { key, at: Date.now(), by: likers.map((id) => room.members[id].name) };
    room.matches.unshift(m);
    return m;
  }
  return null;
}

// ---------- Server-Sent Events ----------
const listeners = new Map(); // code -> Set(res)
function broadcast(code, event, data) {
  const set = listeners.get(code);
  if (!set) return;
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of set) res.write(payload);
}

// ---------- HTTP ----------
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
  '.json': 'application/json',
};

function send(res, status, body, headers = {}) {
  const isObj = typeof body === 'object' && !Buffer.isBuffer(body);
  res.writeHead(status, {
    'Content-Type': isObj ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
    ...headers,
  });
  res.end(isObj ? JSON.stringify(body) : body);
}
async function readBody(req) {
  let size = 0;
  const chunks = [];
  for await (const c of req) {
    size += c.length;
    if (size > 64 * 1024) throw new Error('Request too large');
    chunks.push(c);
  }
  if (!chunks.length) return {};
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
function cookies(req) {
  const out = {};
  for (const part of (req.headers.cookie || '').split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k) out[k] = decodeURIComponent(v.join('='));
  }
  return out;
}
const isAuthed = (req) => !CFG.password || sessions.has(cookies(req).sf_session);

// simple brute-force protection for the password
const loginFails = new Map();
function tooManyFails(ip) {
  const f = loginFails.get(ip);
  return f && f.count >= 8 && Date.now() - f.first < 15 * 60e3;
}
function noteFail(ip) {
  const f = loginFails.get(ip);
  if (!f || Date.now() - f.first > 15 * 60e3) loginFails.set(ip, { count: 1, first: Date.now() });
  else f.count++;
}

function sanitizeSettings(s = {}) {
  const types = Array.isArray(s.types) ? s.types.filter((t) => t === 'movie' || t === 'tv') : ['movie', 'tv'];
  return {
    types: types.length ? types : ['movie', 'tv'],
    jellyfin: HAS_JF ? s.jellyfin !== false : false,
    providers: HAS_TMDB && Array.isArray(s.providers) ? s.providers.map(Number).filter(Number.isFinite).slice(0, 20) : [],
    genres: Array.isArray(s.genres) ? s.genres.map(String).slice(0, 20) : [],
    matchRule: s.matchRule === 'two' ? 'two' : 'all',
    hideWatched: Boolean(s.hideWatched),
    maxCards: Number(s.maxCards) || 300,
  };
}
const cleanName = (n) => String(n || '').replace(/[<>]/g, '').trim().slice(0, 24) || 'Anonymous';

async function api(req, res, url) {
  const p = url.pathname;
  const method = req.method;

  if (p === '/api/config' && method === 'GET') {
    let genres = [];
    if (HAS_TMDB) genres = Object.values(await genreMap().catch(() => ({})));
    if (CFG.demo) return send(res, 200, { demo: true });
    return send(res, 200, {
      authRequired: Boolean(CFG.password),
      authed: isAuthed(req),
      jellyfin: HAS_JF,
      tmdb: HAS_TMDB,
      hideWatchedAvailable: HAS_JF && Boolean(CFG.jfUser),
      region: CFG.region,
      genres: [...new Set(genres)].sort((a, b) => a.localeCompare(b)),
    });
  }

  if (p === '/api/login' && method === 'POST') {
    const ip = req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket.remoteAddress;
    if (tooManyFails(ip)) return send(res, 429, { error: 'Too many attempts. Please wait a while.' });
    const { password } = await readBody(req);
    const a = Buffer.from(String(password || ''));
    const b = Buffer.from(CFG.password);
    if (!CFG.password || (a.length === b.length && crypto.timingSafeEqual(a, b))) {
      const token = rid(24);
      sessions.add(token);
      save();
      const secure = (req.headers['x-forwarded-proto'] || '').includes('https') ? '; Secure' : '';
      return send(res, 200, { ok: true }, {
        'Set-Cookie': `sf_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${180 * 86400}${secure}`,
      });
    }
    noteFail(ip);
    return send(res, 401, { error: 'Wrong password' });
  }

  if (!isAuthed(req)) return send(res, 401, { error: 'Not logged in' });

  if (p === '/api/providers' && method === 'GET') {
    if (!HAS_TMDB) return send(res, 200, { providers: [] });
    try {
      return send(res, 200, { providers: await providerList() });
    } catch (e) {
      return send(res, 502, { error: 'Could not fetch services from TMDB: ' + e.message });
    }
  }

  if (p.startsWith('/api/img/jf/') && method === 'GET') {
    if (!HAS_JF) return send(res, 404, 'Jellyfin not configured');
    const id = p.split('/').pop().replace(/[^a-zA-Z0-9-]/g, '');
    const tag = (url.searchParams.get('tag') || '').replace(/[^a-zA-Z0-9]/g, '');
    try {
      const r = await fetch(`${CFG.jfUrl}/Items/${id}/Images/Primary?maxHeight=900&quality=85${tag ? `&tag=${tag}` : ''}`, {
        headers: jfHeaders(), signal: AbortSignal.timeout(20000),
      });
      if (!r.ok) return send(res, r.status, 'No image');
      res.writeHead(200, {
        'Content-Type': r.headers.get('content-type') || 'image/jpeg',
        'Cache-Control': 'public, max-age=604800, immutable',
      });
      return res.end(Buffer.from(await r.arrayBuffer()));
    } catch {
      return send(res, 502, 'Image error');
    }
  }

  if (p === '/api/rooms' && method === 'POST') {
    const body = await readBody(req);
    const settings = sanitizeSettings(body.settings);
    if (!settings.jellyfin && !settings.providers.length) {
      return send(res, 400, { error: 'Pick at least one source: Jellyfin or a streaming service.' });
    }
    let code;
    do code = roomCode(); while (rooms.has(code));
    const { list, errors } = await buildDeck(settings, code);
    if (!list.length) {
      return send(res, 502, { error: errors[0] || 'No titles found with those settings.' });
    }
    const memberId = rid(12);
    const room = {
      code,
      createdAt: Date.now(),
      lastActive: Date.now(),
      settings,
      members: { [memberId]: { name: cleanName(body.name), joinedAt: Date.now() } },
      deck: list.map((x) => x.key),
      items: Object.fromEntries(list.map((x) => [x.key, x])),
      swipes: { [memberId]: {} },
      matches: [],
      errors,
    };
    rooms.set(code, room);
    save();
    return send(res, 200, { code, memberId });
  }

  const m = p.match(/^\/api\/rooms\/([A-Z0-9]{4,8})(\/[a-z]+)?$/);
  if (m) {
    const room = rooms.get(m[1]);
    if (!room) return send(res, 404, { error: 'That room does not exist (or has expired).' });
    const action = m[2] || '';
    const memberId = url.searchParams.get('member') || '';

    if (action === '/join' && method === 'POST') {
      const body = await readBody(req);
      // Rejoin if the member id already exists
      if (body.memberId && room.members[body.memberId]) return send(res, 200, { code: room.code, memberId: body.memberId });
      if (Object.keys(room.members).length >= 8) return send(res, 400, { error: 'The room is full.' });
      const id = rid(12);
      room.members[id] = { name: cleanName(body.name), joinedAt: Date.now() };
      room.swipes[id] = {};
      room.lastActive = Date.now();
      save();
      broadcast(room.code, 'members', publicRoom(room, null).members);
      return send(res, 200, { code: room.code, memberId: id });
    }

    if (!room.members[memberId]) return send(res, 403, { error: 'You are not a member of this room.' });

    if (action === '' && method === 'GET') return send(res, 200, publicRoom(room, memberId));

    if (action === '/events' && method === 'GET') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      });
      res.write('retry: 3000\n\n');
      if (!listeners.has(room.code)) listeners.set(room.code, new Set());
      listeners.get(room.code).add(res);
      const ping = setInterval(() => res.write(': ping\n\n'), 25000);
      req.on('close', () => {
        clearInterval(ping);
        listeners.get(room.code)?.delete(res);
      });
      return;
    }

    if (action === '/swipe' && method === 'POST') {
      const { key, dir } = await readBody(req);
      if (!room.items[key] || !['L', 'R'].includes(dir)) return send(res, 400, { error: 'Invalid swipe' });
      room.swipes[memberId] ||= {};
      room.swipes[memberId][key] = dir;
      room.lastActive = Date.now();
      const match = dir === 'R' ? checkMatch(room, key) : null;
      save();
      const progress = Object.fromEntries(Object.keys(room.members).map((id) => [id, Object.keys(room.swipes[id] || {}).length]));
      broadcast(room.code, 'progress', progress);
      if (match) broadcast(room.code, 'match', { ...match, item: room.items[key] });
      return send(res, 200, { ok: true, match: match ? { ...match, item: room.items[key] } : null });
    }

    if (action === '/undo' && method === 'POST') {
      const { key } = await readBody(req);
      if (room.swipes[memberId]?.[key]) {
        delete room.swipes[memberId][key];
        // A match stays even if someone undoes their swipe – it was mutual when it happened.
        save();
      }
      return send(res, 200, { ok: true });
    }

    if (action === '/leave' && method === 'POST') {
      delete room.members[memberId];
      delete room.swipes[memberId];
      save();
      broadcast(room.code, 'members', publicRoom(room, null).members);
      return send(res, 200, { ok: true });
    }
  }

  return send(res, 404, { error: 'Not found' });
}

async function serveStatic(req, res, url) {
  let p = decodeURIComponent(url.pathname);
  if (p === '/' || !path.extname(p)) p = '/index.html';
  const file = path.normalize(path.join(__dirname, 'public', p));
  if (!file.startsWith(path.join(__dirname, 'public'))) return send(res, 403, 'Forbidden');
  try {
    const data = await fsp.readFile(file);
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': p === '/index.html' || p === '/sw.js' ? 'no-cache' : 'public, max-age=3600',
    });
    res.end(data);
  } catch {
    send(res, 404, 'Not found');
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  try {
    if (url.pathname.startsWith('/api/')) await api(req, res, url);
    else await serveStatic(req, res, url);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) send(res, 500, { error: 'Server error: ' + e.message });
  }
});

await load();
server.listen(CFG.port, () => {
  console.log(`Jellyswipe listening on :${CFG.port}`);
  console.log(`  Jellyfin: ${HAS_JF ? CFG.jfUrl : 'off'}  |  TMDB: ${HAS_TMDB ? 'on' : 'off'}  |  Region: ${CFG.region}`);
  if (CFG.demo) console.log('  DEMO_MODE is on – the app only serves the in-browser demo.');
  else if (!CFG.password) console.warn('  WARNING: APP_PASSWORD is not set – anyone with the link can use the app.');
});
