// Jellyswipe – demo backend.
// Runs entirely in the browser: sample library, fake streaming services and a
// demo partner who swipes along with you. No server, login or API keys needed.

const PROVIDERS = [
  { id: 8, name: 'Netflix' },
  { id: 337, name: 'Disney+' },
  { id: 1899, name: 'Max' },
  { id: 9, name: 'Prime Video' },
  { id: 350, name: 'Apple TV+' },
  { id: 15, name: 'Hulu' },
].map((p, i) => ({ ...p, logo: null, priority: i + 1 }));

// [title, type, year, minutes, rating, genres, onServer, providerIds, overview]
const SAMPLES = [
  ['The Last Lighthouse', 'movie', 2019, 118, 7.6, ['Drama', 'Mystery'], true, [8], 'A lighthouse keeper starts receiving messages in the storms that roll in every night.'],
  ['Neon Harbor', 'movie', 2022, 104, 6.9, ['Action', 'Thriller'], true, [], 'A retired getaway driver takes one last job in a city that never turns its lights off.'],
  ['Paper Moons', 'movie', 2017, 96, 7.2, ['Comedy', 'Romance'], false, [8, 9], 'Two rival crossword setters fall for each other through the puzzles they publish.'],
  ['Quiet Orbit', 'movie', 2021, 131, 8.1, ['Science Fiction', 'Drama'], true, [1899], 'The only crew member awake on a generation ship has 40 years left until landfall.'],
  ['Midnight Bakery', 'tv', 2023, 45, 7.9, ['Comedy', 'Drama'], false, [8], 'A bakery that only opens after midnight serves the city\'s strangest customers.'],
  ['The Long Fjord', 'movie', 1995, 107, 7.7, ['Drama'], true, [], 'Three siblings row their late father\'s boat the length of a fjord to scatter his ashes.'],
  ['Glass Garden', 'tv', 2020, 52, 8.3, ['Mystery', 'Crime'], true, [337], 'A botanist turned detective solves murders using what grows at the crime scene.'],
  ['Red Comet', 'movie', 2024, 112, 6.8, ['Science Fiction', 'Action'], false, [9], 'A comet turns red overnight, and a high school science club is first to notice why.'],
  ['Small Hours', 'movie', 2016, 88, 7.4, ['Thriller'], true, [], 'A night-shift radio host realises a caller is describing crimes before they happen.'],
  ['Saltwater', 'tv', 2018, 58, 8.0, ['Drama'], true, [1899, 8], 'A fishing village is split in two when the cannery announces it is closing.'],
  ['Northbound', 'movie', 2020, 101, 7.1, ['Adventure', 'Comedy'], false, [350], 'A grandmother and her grandson drive a vintage car to the Arctic Circle.'],
  ['Velvet Signal', 'tv', 2022, 48, 7.5, ['Science Fiction', 'Mystery'], true, [], 'A pirate radio station starts picking up broadcasts from 1968.'],
  ['Copper Sky', 'movie', 2018, 124, 7.8, ['Western', 'Drama'], false, [8], 'A mining town hires a stranger to find out who keeps stealing the copper.'],
  ['The Ninth Door', 'movie', 2023, 99, 6.6, ['Horror', 'Mystery'], true, [15], 'An escape room company builds a ninth room that none of its designers remember.'],
  ['Static Bloom', 'tv', 2024, 40, 7.0, ['Animation', 'Comedy'], false, [337], 'A sentient houseplant tries to keep its chaotic flatmates alive.'],
  ['Wild Atlas', 'tv', 2021, 55, 8.6, ['Documentary'], true, [8], 'Cameras follow animal migrations across six continents over a single year.'],
  ['Ember Road', 'movie', 2015, 115, 7.3, ['Drama', 'Romance'], true, [9], 'Two firefighters meet on the frontline of the worst wildfire season on record.'],
  ['Lowlands', 'tv', 2019, 60, 8.2, ['Crime', 'Drama'], false, [1899], 'A detective returns to the flooded town she grew up in to solve a cold case.'],
  ['Signal Fire', 'movie', 2022, 93, 6.9, ['Family', 'Adventure'], true, [337], 'Kids at a summer camp build a beacon to contact a missing counsellor.'],
  ['The Archive', 'tv', 2023, 50, 7.7, ['Mystery', 'Thriller'], false, [350], 'A night archivist finds files about events that haven\'t happened yet.'],
  ['Harbor Lights', 'movie', 2013, 102, 7.0, ['Comedy'], true, [], 'A wedding band gets stranded on a ferry on New Year\'s Eve.'],
  ['Cold Open', 'tv', 2020, 25, 8.4, ['Comedy'], true, [8, 15], 'Behind the scenes of a struggling late-night sketch show.'],
  ['Orchard', 'movie', 2021, 109, 7.9, ['Drama', 'Family'], false, [9], 'Three generations try to save the family apple orchard during one autumn.'],
  ['Deep Blue Line', 'movie', 2024, 127, 7.2, ['Action', 'Thriller'], true, [1899], 'A submarine crew loses contact with the surface for 72 hours.'],
  ['Mapmakers', 'tv', 2017, 47, 7.6, ['Adventure', 'History'], true, [], 'Rival 18th-century expeditions race to chart an uncharted coastline.'],
  ['Sugar & Smoke', 'tv', 2022, 30, 7.3, ['Documentary'], false, [8], 'Pitmasters and pastry chefs swap kitchens for a week.'],
  ['Afterglow', 'movie', 2019, 94, 7.5, ['Romance', 'Drama'], true, [350], 'Two strangers keep meeting on the same night train across Europe.'],
  ['Kite Season', 'movie', 2023, 86, 7.8, ['Animation', 'Family'], true, [337], 'A shy girl enters the island\'s legendary kite-fighting tournament.'],
  ['Undertow', 'tv', 2024, 55, 7.1, ['Thriller', 'Crime'], false, [15], 'A lifeguard witnesses something at sea that nobody else believes.'],
  ['The Quiet Room', 'movie', 2018, 110, 8.0, ['Drama'], true, [], 'A family therapist takes on her toughest case: her own family.'],
];

const OVERVIEW_SV = [
  "En fyrvaktare börjar få meddelanden i stormarna som drar in varje natt.",
  "En pensionerad flyktbilschaufför tar ett sista jobb i en stad där ljuset aldrig släcks.",
  "Två rivaliserande korsordsmakare blir kära i varandra genom korsorden de publicerar.",
  "Den enda vakna besättningsmedlemmen på ett generationsskepp har 40 år kvar till landning.",
  "Ett bageri som bara har öppet efter midnatt får stadens märkligaste kunder.",
  "Tre syskon ror sin döde fars båt genom hela fjorden för att sprida hans aska.",
  "En botaniker som blivit detektiv löser mord med hjälp av det som växer på brottsplatsen.",
  "En komet blir röd över en natt, och en gymnasieklubb i naturvetenskap är först med att förstå varför.",
  "En nattradioprogramledare inser att en lyssnare beskriver brott innan de händer.",
  "Ett fiskeläge splittras när konservfabriken meddelar att den ska stänga.",
  "En mormor och hennes barnbarn kör en veteranbil till polcirkeln.",
  "En piratradiostation börjar ta emot sändningar från 1968.",
  "En gruvstad anlitar en främling för att ta reda på vem som stjäl kopparn.",
  "Ett escape room-företag bygger ett nionde rum som ingen av dess designers minns.",
  "En krukväxt med medvetande försöker hålla sina kaotiska rumskamrater vid liv.",
  "Kameror följer djurens vandringar över sex kontinenter under ett enda år.",
  "Två brandmän möts vid fronten av den värsta skogsbrandssäsongen någonsin.",
  "En kriminalare återvänder till den översvämmade staden hon växte upp i för att lösa ett gammalt fall.",
  "Barn på ett sommarläger bygger en fyr för att få kontakt med en försvunnen ledare.",
  "En nattarkivarie hittar akter om händelser som ännu inte har inträffat.",
  "Ett bröllopsband blir strandsatt på en färja på nyårsafton.",
  "Bakom kulisserna på ett krisande sketchprogram sent på kvällen.",
  "Tre generationer försöker rädda familjens äppelodling under en höst.",
  "En ubåtsbesättning tappar kontakten med ytan i 72 timmar.",
  "Rivaliserande expeditioner på 1700-talet tävlar om att kartlägga en okänd kust.",
  "Grillmästare och konditorer byter kök med varandra under en vecka.",
  "Två främlingar möts gång på gång på samma nattåg genom Europa.",
  "En blyg flicka anmäler sig till öns legendariska drakflygartävling.",
  "En livräddare ser något ute till havs som ingen annan tror på.",
  "En familjeterapeut tar sig an sitt svåraste fall: sin egen familj."
];

const GENRE_SV = { Drama: 'Drama', Mystery: 'Mysterium', Action: 'Action', Thriller: 'Thriller', Comedy: 'Komedi', Romance: 'Romantik', 'Science Fiction': 'Science fiction', Crime: 'Kriminal', Adventure: 'Äventyr', Western: 'Western', Horror: 'Skräck', Animation: 'Animerat', Documentary: 'Dokumentär', Family: 'Familj', History: 'Historia' };

const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

function poster(i) {
  const h = (i * 47 + 200) % 360, h2 = (h + 50) % 360, h3 = (h + 180) % 360;
  const cx = 120 + ((i * 37) % 160), cy = 150 + ((i * 29) % 120), r = 60 + ((i * 7) % 50);
  const y1 = 420 + ((i * 9) % 60), y2 = 360 + ((i * 13) % 80), y3 = 430 + ((i * 7) % 50);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="hsl(${h},60%,55%)"/><stop offset="1" stop-color="hsl(${h2},55%,14%)"/></linearGradient></defs>` +
    `<rect width="400" height="600" fill="url(#g)"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="hsl(${h3},70%,72%)" opacity=".55"/>` +
    `<path d="M0 ${y1} Q200 ${y2} 400 ${y3} L400 600 L0 600Z" fill="hsl(${h},40%,10%)" opacity=".8"/></svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

const buildItems = (lang) => SAMPLES.map(([title, type, year, mins, rating, genres, onServer, provs, overview], i) => ({
  key: `demo:${i}`,
  type, title, year, rating,
  genres: lang === 'sv' ? genres.map((g) => GENRE_SV[g] || g) : genres,
  overview: lang === 'sv' ? OVERVIEW_SV[i] : overview,
  runtime: type === 'movie' ? mins : null,
  poster: poster(i),
  sources: [
    ...(onServer ? [{ kind: 'jellyfin', name: 'Jellyfin', url: '#demo' }] : []),
    ...provs.map((id) => ({ kind: 'stream', providerId: id, name: PROVIDERS.find((p) => p.id === id).name, logo: null, url: '#demo' })),
  ],
}));

export class DemoBackend {
  constructor(lang = 'en') {
    this.lang = lang;
    this.room = null;
    this.handlers = null;
    this.timer = null;
  }

  async handle(path, opts = {}) {
    path = path.replace(/^\//, '');
    const method = opts.method || 'GET';
    const body = opts.body || {};
    await new Promise((r) => setTimeout(r, 120)); // feel like a network
    if (path === 'api/config') {
      const genres = [...new Set(buildItems(this.lang).flatMap((x) => x.genres))].sort((a, b) => a.localeCompare(b, this.lang));
      return { demo: true, authRequired: false, authed: true, jellyfin: true, tmdb: true, hideWatchedAvailable: false, region: 'Demo', genres };
    }
    if (path === 'api/providers') return { providers: PROVIDERS };
    if (path === 'api/rooms' && method === 'POST') return this.create(body);
    const m = path.match(/^api\/rooms\/([A-Z0-9]+)(\/[a-z]+)?/);
    if (m) {
      const action = m[2] || '';
      if (action === '/join') {
        if (!this.room) this.create({ name: 'Host', settings: { types: ['movie', 'tv'], jellyfin: true, providers: PROVIDERS.map((p) => p.id) } });
        this.room.members.me.name = body.name || 'You';
        return { code: this.room.code, memberId: 'me' };
      }
      if (!this.room) throw Object.assign(new Error('That room does not exist (or has expired).'), { status: 404 });
      if (action === '' && method === 'GET') return this.state();
      if (action === '/swipe') return this.swipe('me', body.key, body.dir);
      if (action === '/undo') { delete this.room.swipes.me[body.key]; return { ok: true }; }
      if (action === '/leave') { this.stop(); return { ok: true }; }
    }
    throw Object.assign(new Error('Not available in the demo'), { status: 404 });
  }

  create({ name, settings }) {
    const s = { types: settings.types?.length ? settings.types : ['movie', 'tv'], jellyfin: settings.jellyfin !== false, providers: settings.providers || [], genres: settings.genres || [], matchRule: settings.matchRule || 'all' };
    let list = buildItems(this.lang).filter((it) => s.types.includes(it.type));
    list = list.filter((it) => (s.jellyfin && it.sources.some((x) => x.kind === 'jellyfin')) || it.sources.some((x) => s.providers.includes(x.providerId)));
    if (s.genres.length) list = list.filter((it) => it.genres.some((g) => s.genres.includes(g)));
    if (!list.length) throw Object.assign(new Error('No titles found with those settings.'), { status: 502 });
    list = list.slice().sort((a, b) => hash(a.key + 'x') - hash(b.key + 'x'));
    this.room = {
      code: 'DEMO',
      settings: s,
      deck: list,
      members: { me: { name: name || 'You' } },
      swipes: { me: {}, bot: {} },
      matches: [],
    };
    return { code: 'DEMO', memberId: 'me' };
  }

  state() {
    const r = this.room;
    return {
      code: r.code,
      settings: r.settings,
      members: Object.entries(r.members).map(([id, m]) => ({ id, name: m.name, swiped: Object.keys(r.swipes[id] || {}).length, me: id === 'me' })),
      deckSize: r.deck.length,
      items: r.deck,
      mySwipes: r.swipes.me,
      matches: r.matches,
      errors: [],
    };
  }

  swipe(who, key, dir) {
    const r = this.room;
    const item = r.deck.find((x) => x.key === key);
    if (!item) return { ok: false };
    r.swipes[who][key] = dir;
    this.emit('progress', Object.fromEntries(Object.keys(r.members).map((id) => [id, Object.keys(r.swipes[id]).length])));
    let match = null;
    const ids = Object.keys(r.members);
    if (dir === 'R' && ids.length > 1 && !r.matches.some((m) => m.key === key) && ids.every((id) => r.swipes[id][key] === 'R')) {
      match = { key, at: Date.now(), by: ids.map((id) => r.members[id].name), item };
      r.matches.unshift(match);
      if (who !== 'me') this.emit('match', match);
    }
    return { ok: true, match };
  }

  // The demo partner joins after a moment and swipes at a human-ish pace.
  connect(handlers) {
    this.handlers = handlers;
    this.stop();
    const r = this.room;
    const startBot = () => {
      if (!r.members.bot) {
        r.members.bot = { name: 'Robin (demo)' };
        this.emit('members', this.state().members);
      }
      const step = () => {
        const next = r.deck.find((it) => !r.swipes.bot[it.key]);
        if (!next) return;
        // Robin likes about 60% of titles – and anything you've already liked a bit more often.
        const base = hash(next.key) % 100 < 60;
        const dir = base || (r.swipes.me[next.key] === 'R' && hash(next.key + 'y') % 3 === 0) ? 'R' : 'L';
        this.swipe('bot', next.key, dir);
        this.timer = setTimeout(step, 1400 + (hash(next.key + 'z') % 1600));
      };
      this.timer = setTimeout(step, 1200);
    };
    if (r.members.bot) startBot();
    else this.timer = setTimeout(startBot, 1500);
  }

  stop() { clearTimeout(this.timer); }

  emit(event, data) { this.handlers?.[event]?.(data); }
}
