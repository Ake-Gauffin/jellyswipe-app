<p align="center">
  <img src="public/icon.svg" width="96" alt="Jellyswipe logo">
</p>

<h1 align="center">Jellyswipe</h1>

<p align="center">
  <b>Tinder for movie night.</b> Everyone swipes on their own phone. Anything you all swipe right on is a match.<br>
  Works with your <b>Jellyfin</b> library and, optionally, streaming services like Netflix, Disney+ and Max.
</p>

<p align="center">
  <a href="https://ake-gauffin.github.io/jellyswipe-app/"><b>▶ Try the live demo</b></a> – no install, no login
</p>

<p align="center">
  <img src="docs/screenshots.png" alt="Screenshots: start screen, swiping, details, match and match list">
</p>

---

## Features

- 🎬 **Your Jellyfin library.** Movies and series with posters, descriptions, genres, ratings and runtime pulled from your own server.
- 📺 **Streaming services (optional).** Add titles from Netflix, Disney+, Max, Prime Video and more, per country, via TMDB/JustWatch. Each room picks its own services.
- 🔗 **Smart merging.** A title that's both on your server and on a streaming service shows up as one card with both sources.
- ⚡ **Real-time matches.** When everyone likes the same title, every phone in the room shows the match instantly, with *Play on Jellyfin* / *Watch on Netflix* buttons.
- 👥 **Rooms for 2–8 people.** Share a link or a 5-character room code. Match when *everyone* likes it, or when *any two* do.
- 🙈 **Hide watched.** Optionally skip anything you've already seen on Jellyfin.
- 🏷️ **Genre filter,** **undo,** and keyboard shortcuts on desktop (← → ↑).
- 🌐 **English and Swedish.** Picked automatically from the browser language, with a toggle on the start screen. Adding a language means adding one dictionary to `public/i18n.js`.
- 📱 **Installable PWA.** Add it to your home screen for a full-screen, app-like feel.
- 🔒 **Password protected,** with brute-force throttling. API keys never leave the server, and Jellyfin images are proxied.
- 🪶 **Tiny.** One Node.js file, zero npm dependencies, runs happily on a Raspberry Pi (amd64 + arm64).

## Demo mode

Want to try it before setting anything up? Jellyswipe has a built-in demo that runs entirely in the browser: a sample library, fake streaming services and a demo partner, **Robin**, who swipes along with you, so you can get real matches on your own.

There are three ways to open it:

- **Online:** the [live demo](https://ake-gauffin.github.io/jellyswipe-app/) on GitHub Pages
- **On any Jellyswipe install:** tap **Try the demo** on the login screen, or add `?demo` to the URL
- **As a public demo server:** set `DEMO_MODE=true`. The server then only serves the demo and never touches Jellyfin or TMDB.

To publish the demo for your fork, go to **Settings → Pages → Source** and choose **GitHub Actions**. The included workflow deploys the demo to `https://<your-github-user>.github.io/<repo>/` on every push.

## How it works

1. One person creates a room and picks what goes into the deck: movies and/or series, Jellyfin and/or streaming services, and optional genres.
2. Everyone gets **the same shuffled deck** and swipes independently: right = yes, left = no.
3. As soon as the match rule is met, everyone sees **"It's a match!"** All matches are collected on the ♥ screen.

---

## Quick start (Docker)

### 1. Get your keys

| Key | Where | Needed? |
|---|---|---|
| **Jellyfin API key** | Jellyfin → *Dashboard* → *API Keys* → **+** | Yes, for Jellyfin titles |
| **TMDB key** | Free account at [themoviedb.org](https://www.themoviedb.org/) → *Settings* → *API* → *Create* → *Developer*. Either the **API Key** or the **API Read Access Token** works. | Only for streaming services |

### 2. Download and configure

```bash
git clone https://github.com/Ake-Gauffin/jellyswipe-app.git
cd jellyswipe-app
cp .env.example .env
nano .env
```

At minimum, set:

```env
APP_PASSWORD=something-long-and-random
JELLYFIN_URL=http://192.168.1.10:8096        # how the container reaches Jellyfin
JELLYFIN_API_KEY=your-jellyfin-api-key
JELLYFIN_PUBLIC_URL=https://jellyfin.example.com   # used for "Play on Jellyfin" links
TMDB_API_KEY=your-tmdb-key                   # optional
REGION=US                                    # your country, for streaming availability
```

### 3. Start it

```bash
docker compose up -d --build
docker compose logs -f
```

> On older installs with Compose v1, use `docker-compose` (with a hyphen) instead of `docker compose`.

You should see:

```
Jellyswipe listening on :8080
  Jellyfin: http://192.168.1.10:8096  |  TMDB: on  |  Region: US
```

Open **http://&lt;your-server-ip&gt;:8090**, log in, create a room and send the link to whoever you're watching with.

### Prebuilt image (optional)

The included GitHub Actions workflow publishes a multi-arch image (amd64 + arm64) to GitHub Container Registry on every push to `main`. To use it instead of building locally, replace `build: .` in `docker-compose.yml` with:

```yaml
image: ghcr.io/ake-gauffin/jellyswipe-app:latest
```

### Without Docker

You need Node.js 20 or newer. There are no dependencies to install:

```bash
cp .env.example .env   # then edit it
set -a; source .env; set +a
node server.js
```

---

## Configuration

All settings are environment variables, read from `.env` by Docker Compose.

| Variable | Default | Description |
|---|---|---|
| `APP_PASSWORD` | *(none)* | Password for the app. **Strongly recommended:** without it, anyone with the URL can browse your library. |
| `JELLYFIN_URL` | *(none)* | Address the server uses to reach Jellyfin, e.g. `http://192.168.1.10:8096` or `http://jellyfin:8096` |
| `JELLYFIN_API_KEY` | *(none)* | Jellyfin API key |
| `JELLYFIN_PUBLIC_URL` | `JELLYFIN_URL` | Public Jellyfin address for the *Play on Jellyfin* links |
| `JELLYFIN_USER` | *(none)* | Your Jellyfin username. Enables *Hide what I've already watched*. |
| `TMDB_API_KEY` | *(none)* | TMDB API key or read access token. Leave empty to use Jellyfin only. |
| `REGION` | `US` | Country for streaming availability ([ISO 3166-1](https://en.wikipedia.org/wiki/ISO_3166-1_alpha-2), e.g. `GB`, `DE`, `SE`) |
| `LANGUAGE` | `en-US` | Language for TMDB titles and descriptions (e.g. `de-DE`, `sv-SE`). The UI language is chosen per user in the app. |
| `TMDB_PAGES_PER_SERVICE` | `3` | Pages of 20 popular titles fetched per service and type |
| `ROOM_TTL_DAYS` | `30` | Days before inactive rooms are deleted |
| `PORT` | `8080` | Port inside the container |
| `DATA_DIR` | `/data` | Where rooms and sessions are stored |
| `DEMO_MODE` | `false` | Serve only the in-browser demo (no login, no Jellyfin/TMDB) |

Rooms, swipes and matches are saved to a Docker volume (`jellyswipe-data`), so they survive restarts and updates.

**Jellyfin in its own Docker network?** Uncomment the `networks` section in `docker-compose.yml`, use your network's name (check with `docker network ls`), and set `JELLYFIN_URL=http://jellyfin:8096`.

---

## Exposing it to the internet

Put Jellyswipe behind the reverse proxy you already use for Jellyfin, on its own subdomain (e.g. `swipe.example.com`).

1. **DNS:** add a record for the subdomain that points to the same place as your Jellyfin domain. A `CNAME` to it works.
2. **Reverse proxy:** forward to `http://<server-ip>:8090` and **turn off response buffering**. Matches are pushed live with Server-Sent Events, and buffering delays them.

<details>
<summary><b>nginx</b> (+ certbot)</summary>

`/etc/nginx/sites-available/swipe.example.com`:

```nginx
server {
    listen 80;
    server_name swipe.example.com;

    location / {
        proxy_pass http://127.0.0.1:8090;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_http_version 1.1;
        proxy_buffering off;
        proxy_cache off;
        proxy_read_timeout 1h;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/swipe.example.com /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d swipe.example.com
```
</details>

<details>
<summary><b>Caddy</b></summary>

```caddy
swipe.example.com {
    reverse_proxy 127.0.0.1:8090
}
```

Caddy handles HTTPS and streaming responses automatically.
</details>

<details>
<summary><b>Nginx Proxy Manager</b></summary>

Add a *Proxy Host* for `swipe.example.com` that forwards to `http://<server-ip>:8090`.

- Enable *Block Common Exploits* and *Websockets Support*
- *SSL* tab: request a new certificate and enable *Force SSL*
- *Advanced* tab:
  ```nginx
  proxy_buffering off;
  proxy_cache off;
  proxy_read_timeout 1h;
  ```
</details>

<details>
<summary><b>Traefik</b> (Docker labels)</summary>

```yaml
    labels:
      - traefik.enable=true
      - traefik.http.routers.jellyswipe.rule=Host(`swipe.example.com`)
      - traefik.http.routers.jellyswipe.entrypoints=websecure
      - traefik.http.routers.jellyswipe.tls.certresolver=letsencrypt
      - traefik.http.services.jellyswipe.loadbalancer.server.port=8080
```
</details>

<details>
<summary><b>Cloudflare Tunnel</b></summary>

Add a *Public Hostname* `swipe.example.com` → `http://<server-ip>:8090`. No ports need to be opened on your router.
</details>

---

## Troubleshooting

**The site works on mobile data but not from home (blank page or timeout).**
Many ISP routers don't support *NAT loopback*: devices on your home network can't reach your own public IP. Your options:
- At home, use the local address `http://<server-ip>:8090`.
- Run a local DNS server (Pi-hole, AdGuard Home, router DNS overrides) that resolves your subdomain to the server's LAN IP.
- On a single computer, add `<server-ip> swipe.example.com` to `/etc/hosts`.
- If your router has a *NAT loopback* / *hairpin NAT* option, turn it on.

**"Could not fetch from Jellyfin".** Check `JELLYFIN_URL` from the container's point of view. `localhost` inside the container is the container itself, not your host.

**Matches only show up after a refresh.** Your reverse proxy is buffering. Add `proxy_buffering off;` (see above).

**No streaming services in the list.** `TMDB_API_KEY` is missing or invalid. Check the startup log for `TMDB: on`.

**Updating:**

```bash
git pull && docker compose up -d --build
```

---

## Development

```
server.js               # HTTP server: rooms, swipes, matching, Jellyfin + TMDB, SSE
public/index.html       # UI markup
public/app.js           # client logic: swipe gestures, rooms, live updates
public/style.css        # styling
public/demo.js          # in-browser demo backend (sample library + demo partner)
public/i18n.js          # translations (English source strings → other languages)
Dockerfile, docker-compose.yml, .env.example
.github/workflows/      # multi-arch Docker image + GitHub Pages demo
```

Run locally with `node server.js` (Node 20+). There's no build step and nothing to install. Room state is kept in memory and written to `DATA_DIR/rooms.json`.

### API overview

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/config` | Feature flags, region, genres |
| `POST` | `/api/login` | Exchange the password for a session cookie |
| `GET` | `/api/providers` | Streaming services available in `REGION` |
| `POST` | `/api/rooms` | Create a room and build its deck |
| `POST` | `/api/rooms/:code/join` | Join a room |
| `GET` | `/api/rooms/:code?member=` | Room state |
| `POST` | `/api/rooms/:code/swipe` | Swipe a card (`{ key, dir: "L" \| "R" }`) |
| `POST` | `/api/rooms/:code/undo` | Undo a swipe |
| `GET` | `/api/rooms/:code/events` | Server-Sent Events: members, progress, matches |

Contributions are welcome: open an issue or a pull request.

---

## Credits

- Streaming availability data is provided by [JustWatch](https://www.justwatch.com) via [TMDB](https://www.themoviedb.org).
- This product uses the TMDB API but is not endorsed or certified by TMDB.
- Jellyswipe is an independent project and is not affiliated with the Jellyfin project, Netflix or any other streaming service.

## License

[MIT](LICENSE)
