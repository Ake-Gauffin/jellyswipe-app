// Jellyswipe – translations. English is the source language; add a language by
// adding a dictionary below (keys are the English strings) and an entry in LANGS.

export const LANGS = { en: 'English', sv: 'Svenska' };

const DICT = {
  sv: {
      "Enter the password to get in.": "Skriv in lösenordet för att komma in.",
      "Password": "Lösenord",
      "Log in": "Logga in",
      "just looking?": "vill du bara kika?",
      "Try the demo – no login needed": "Testa demon – ingen inloggning",
      "Swipe on your own. Anything you all like is a match.": "Swipea var för sig. Det ni alla gillar blir en match.",
      "Your name": "Ditt namn",
      "e.g. Alex": "t.ex. Alex",
      "Create a room": "Skapa nytt rum",
      "or join a room": "eller gå med i ett rum",
      "ROOM CODE": "RUMSKOD",
      "Join": "Gå med",
      "Back": "Tillbaka",
      "New room": "Nytt rum",
      "What do you want to watch?": "Vad vill ni titta på?",
      "Movies": "Filmer",
      "Series": "Serier",
      "Your server": "Din server",
      "Jellyfin library": "Jellyfin-biblioteket",
      "Hide what I've already watched": "Dölj sådant jag redan sett",
      "Streaming services": "Streamingtjänster",
      "Pick the services you have. Their titles are added to the deck.": "Välj de tjänster ni har. Titlarna som finns där kommer med i kortleken.",
      "Loading services…": "Laddar tjänster…",
      "Show more services": "Visa fler tjänster",
      "Genres": "Genrer",
      "(optional)": "(valfritt)",
      "When is it a match?": "När blir det match?",
      "Everyone likes it": "Alla gillar",
      "Any two like it": "Två gillar",
      "Create room": "Skapa rum",
      "Leave room": "Lämna rummet",
      "Share room": "Dela rummet",
      "Room": "Rum",
      "Matches": "Matcher",
      "Out of cards!": "Slut på kort!",
      "You've gone through the whole deck.": "Du har gått igenom hela kortleken.",
      "Show matches": "Visa matcher",
      "Fetching titles…": "Hämtar titlar…",
      "Undo": "Ångra",
      "Nope": "Nej",
      "Like": "Ja",
      "More info": "Mer info",
      "Your matches": "Era matcher",
      "No matches yet. Keep swiping!": "Inga matcher än. Fortsätt swipea!",
      "It's a": "Det är en",
      "match!": "match!",
      "Keep swiping": "Fortsätt swipea",
      "Exit": "Avsluta",
      "Robin swipes along with you": "Robin swipear med dig",
      "Streaming data from <a href=\"https://www.justwatch.com\" target=\"_blank\" rel=\"noopener\">JustWatch</a>\n        via <a href=\"https://www.themoviedb.org\" target=\"_blank\" rel=\"noopener\">TMDB</a>.\n        This product uses the TMDB API but is not endorsed or certified by TMDB.": "Streamingdata från <a href=\"https://www.justwatch.com\" target=\"_blank\" rel=\"noopener\">JustWatch</a>\n        via <a href=\"https://www.themoviedb.org\" target=\"_blank\" rel=\"noopener\">TMDB</a>.\n        This product uses the TMDB API but is not endorsed or certified by TMDB.",
      "Error {status}": "Fel {status}",
      "Cannot reach the Jellyswipe server.": "Kan inte nå Jellyswipe-servern.",
      "This is the hosted demo – install Jellyswipe to use your own library.": "Det här är demon – installera Jellyswipe för att använda ditt eget bibliotek.",
      "In the real app this opens the title on your server or streaming service.": "I den riktiga appen öppnas titeln på din server eller streamingtjänst.",
      "Continue in room {code}": "Fortsätt i rum {code}",
      "Enter a room code.": "Skriv in en rumskod.",
      "Enter your name first.": "Skriv ditt namn först.",
      "Pick Jellyfin and/or at least one streaming service.": "Välj Jellyfin och/eller minst en streamingtjänst.",
      "{name} joined the room!": "{name} gick med i rummet!",
      "You": "Du",
      "Waiting for company… share the room code": "Väntar på sällskap… dela rumskoden",
      "Movie": "Film",
      "On your server": "På din server",
      "YES!": "JA!",
      "NOPE": "NEJ",
      "No description.": "Ingen beskrivning.",
      "Could not save swipe: ": "Kunde inte spara swipen: ",
      "Liked by {names}": "{names} gillade den",
      "Play on Jellyfin": "Spela på Jellyfin",
      "Watch on {service}": "Se på {service}",
      "Demo room created – Robin will join in a moment": "Demorum skapat – Robin ansluter strax",
      "In the real app this shares an invite link.": "I den riktiga appen delas en inbjudningslänk här.",
      "Swipe with me on Jellyswipe! Room code: {code}": "Swipea med mig i Jellyswipe! Rumskod: {code}",
      "Room {code} created – link copied": "Rum {code} skapat – länken är kopierad",
      "Link copied": "Länken är kopierad",
      "Room code: {code}": "Rumskod: {code}",
      "That room does not exist (or has expired).": "Rummet finns inte (eller har gått ut).",
      "Not available in the demo": "Finns inte i demon",
      "No titles found with those settings.": "Hittade inga titlar med de inställningarna.",
      "Too many attempts. Please wait a while.": "För många försök. Vänta en stund.",
      "Wrong password": "Fel lösenord",
      "Not logged in": "Inte inloggad",
      "Pick at least one source: Jellyfin or a streaming service.": "Välj minst en källa: Jellyfin eller en streamingtjänst.",
      "The room is full.": "Rummet är fullt.",
      "You are not a member of this room.": "Du är inte med i det här rummet.",
      "Invalid swipe": "Ogiltig swipe",
      "Not found": "Hittades inte",
      "Could not fetch from Jellyfin: ": "Kunde inte hämta från Jellyfin: ",
      "Could not fetch from streaming services: ": "Kunde inte hämta från streamingtjänsterna: ",
      "Could not fetch services from TMDB: ": "Kunde inte hämta tjänster från TMDB: ",
      "Server error: ": "Serverfel: ",
      "Liked": "Gillade"
  },
};

const KEY = 'jellyswipe-lang';
let lang = (() => {
  try { const saved = localStorage.getItem(KEY); if (saved && LANGS[saved]) return saved; } catch {}
  const nav = (navigator.languages || [navigator.language || 'en']).map((l) => l.slice(0, 2).toLowerCase());
  return nav.find((l) => LANGS[l]) || 'en';
})();

export const getLang = () => lang;

export function setLang(l) {
  if (!LANGS[l]) return;
  lang = l;
  try { localStorage.setItem(KEY, l); } catch {}
  applyStatic();
}

/** Translate an English string, filling {placeholders} from vars. */
export function t(en, vars = {}) {
  const s = (DICT[lang] && DICT[lang][en]) || en;
  return s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? `{${k}}`));
}

/** Translate a message from the server, including "Prefix: details" messages. */
export function tMsg(msg) {
  if (!msg || lang === 'en') return msg;
  const d = DICT[lang] || {};
  if (d[msg]) return d[msg];
  for (const k of Object.keys(d)) if (k.endsWith(': ') && msg.startsWith(k)) return d[k] + msg.slice(k.length);
  return msg;
}

/** Translate elements marked with data-i18n / data-i18n-ph / data-i18n-aria / data-i18n-title / data-i18n-html. */
export function applyStatic(root = document) {
  document.documentElement.lang = lang;
  for (const el of root.querySelectorAll('[data-i18n]')) {
    el.dataset.i18n ||= el.textContent.trim();
    el.textContent = t(el.dataset.i18n);
  }
  for (const el of root.querySelectorAll('[data-i18n-html]')) {
    el.dataset.i18nHtml ||= el.innerHTML.trim();
    el.innerHTML = t(el.dataset.i18nHtml);
  }
  for (const [attr, data] of [['placeholder', 'i18nPh'], ['aria-label', 'i18nAria'], ['title', 'i18nTitle']]) {
    const sel = '[data-' + data.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()) + ']';
    for (const el of root.querySelectorAll(sel)) {
      el.dataset[data] ||= el.getAttribute(attr);
      el.setAttribute(attr, t(el.dataset[data]));
    }
  }
}
