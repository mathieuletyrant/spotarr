<div align="center">

<img src="apps/web/src/assets/logo.svg" width="96" alt="Spotarr" />

# Spotarr

**Share a link from your iPhone. Get the film.**
A reel, a TikTok, a YouTube video, an article, a film's page on Letterboxd, AlloCiné or Wikipedia: Spotarr finds the movie or TV show it is about, and adds it to your library through Seerr.

[![Image](https://img.shields.io/badge/ghcr.io-mathieuletyrant%2Fspotarr-e9a020?logo=docker&logoColor=white)](https://github.com/mathieuletyrant/spotarr/pkgs/container/spotarr)
![Bun](https://img.shields.io/badge/Bun-1.4-f6ecdf?logo=bun&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178c6?logo=typescript&logoColor=white)
[![Umbrel](https://img.shields.io/badge/Umbrel-community%20app%20store-3a2a1f)](https://github.com/mathieuletyrant/umbrel-community-app-store)

<img src="docs/screenshots/history-dark.png" alt="The History page, in dark mode" />

<img src="docs/screenshots/phones.png" width="520" alt="The History in light mode and a Share's page in dark mode, on an iPhone" />

</div>

## ✨ What it does

- 🎞️ **Watches and listens.** A video (Instagram, TikTok, YouTube…) is downloaded, then an LLM looks at a few frames and hears the sound. The title is often only said out loud.
- 📰 **Reads any page.** A page linking to IMDb or TMDB (Letterboxd, Wikipedia) names its work at once, without the LLM. Any other link (an article, AlloCiné, a photo post, a poster) is read by the LLM: the page's title, description, text and pictures.
- 🎯 **Confirms on TMDB.** It keeps the titles that exist on TMDB, with a poster and a confidence. A video or an article naming three films gives three candidates.
- 📚 **Knows your library.** Seerr tells what is already there.
- ➕ **Adds in one click**, or on its own: auto add requests a candidate on its own when one of your rules holds (movies or TV shows, a single candidate, confidence, TMDB rating), with a preview of what each rule would have added. A TV show gets season 1 only.
- 📺 **Says where to watch it already**: pick your country and the streaming platforms you subscribe to (Settings → Streaming), and a candidate streaming on one of them links to it, next to a link to your library (Jellyfin, Plex) when the title is there. No need to add what you can already watch.
- ⭐ **Keeps the rest for later.** A rule can put candidates in Seerr's watchlist instead of requesting them: nothing is downloaded, JellyTV shows them, and a title leaves the watchlist once available. Seerr must use Jellyfin or Emby: it hides its own watchlist from Plex accounts.
- 🔗 **Opens a title in another app.** Set an App link (Settings → Connections → App link) and every candidate gets an Open button to its page there. With [Quai](https://quai.stream): `quai://movie/{tmdbId}` for movies, `quai://series/{tvdbId}` for TV shows.
- 🛋️ **Keeps TV shows in Snug.** With [Snug](https://github.com/mathieuletyrant/snug), a rule (or a click) puts a TV show on Snug's Watchlist instead of Seerr: say, movies to Seerr's watchlist and TV shows to Snug's. Set it in Settings → Connections → Snug with the URL Snug shows in its Settings → Integrations → Spotarr.
- 📺 **Waits for you on the TV.** With Jellyfin, a collection keeps what you spotted, once downloaded and until watched: under Collections, on the Apple TV too.
- 🖥️ **A web UI** for the history, the candidates and the settings, in light and dark.

## 🏠 Install

**On Umbrel**: add [Mathieu's community app store](https://github.com/mathieuletyrant/umbrel-community-app-store) and install Spotarr. Sign in with the default password umbrelOS shows: it is the API token.

**With Docker Compose**:

```yaml
services:
  spotarr:
    image: ghcr.io/mathieuletyrant/spotarr:latest
    ports:
      - "3000:3000"
    volumes:
      - ./data:/data
    restart: unless-stopped
```

Run `docker compose up -d`, then open http://localhost:3000. The API token is printed in the logs at every start (`docker compose logs spotarr`), and the UI asks for it once. Optional environment variables: `PORT` (default `3000`), `DATA_DIR` (default `/data`), and `API_TOKEN`, which sets the token instead of generating one.

**Then, in Settings**:
1. Paste an [OpenRouter](https://openrouter.ai) API key (or any OpenAI-compatible API) and a [TMDB](https://www.themoviedb.org/settings/api) read access token.
2. Optional: set Seerr's URL and API key, to add titles from Spotarr and to know what the library already has. Without Seerr, Spotarr still identifies: enough for an app that adds titles itself, like [Quai](https://quai.stream).
3. Optional: in the Jellyfin tab, set Jellyfin's URL, an API key (Dashboard → API Keys) and your user. Spotarr keeps a collection, "Spotted", of the titles added from a Share that Jellyfin has and you have not watched. It shows under Collections, in the browser and in JellyTV.
4. Check that the Status at the top shows everything as Working.

An identification costs about $0.01 with the default model. Settings shows the cost of the last 30 days.

## 📱 Share from the iPhone

[`shortcuts/Spotarr.shortcut`](shortcuts/Spotarr.shortcut) puts **Spotarr** in the share sheet for links: share one, and a notification says "Sent to Spotarr", or shows Spotarr's error.

1. Open the file on the iPhone (AirDrop it, or open it from GitHub), or on a Mac signed in to the same iCloud account.
2. Add it, then edit it (Shortcuts → Spotarr → ⋯): in the second Text action, replace `PASTE-YOUR-API-TOKEN-HERE` with the API token (Settings → Access → Copy). The first one is Spotarr's address, `http://umbrel.local:3838` on Umbrel.
3. In any app, Share → More → Spotarr. The link shows up in the History.

**From outside home, through Cloudflare Access** (Spotarr itself needs nothing more):

1. In the Cloudflare tunnel, add a public hostname, e.g. `spotarr.example.com`, pointing to the Umbrel's address on port `3838`.
2. In Zero Trust → Access, add an application for that hostname, with two policies. The first is **Service Auth** with a new service token: copy its Client ID and Client Secret, since the secret is shown once. The second is **Allow**, with your email, for the web UI in a browser.
3. In the Shortcut, set the first Text action to `https://spotarr.example.com`, and paste the Client ID and Client Secret into the third and fourth. Then it works at home and away. Left empty, the headers are sent empty, which is fine at home.

If Cloudflare refuses the call, the notification shows its answer instead of "Sent to Spotarr".

The file holds no secret, so it can be shared; once imported, it keeps your token in plain text, so do not share that copy. It is generated by `bun shortcuts/build.ts` (macOS only, signs it with `shortcuts sign`).

<details>
<summary>Build it by hand instead</summary>

New Shortcut, ⓘ → Show in Share Sheet, receiving URLs. Then these actions:

1. **Get Contents of URL**: `http://umbrel.local:3838/api/spotarr.v1.SpotarrService/CreateShare`, method POST.
   - Headers: `Authorization` = `Bearer <your API token>`. Through Cloudflare, also `CF-Access-Client-Id` and `CF-Access-Client-Secret`.
   - Request body: JSON, with one text field `url` = Shortcut Input.
2. **Get Dictionary Value** `share` in Contents of URL.
3. **If** Dictionary Value has any value: **Show Notification** "Sent to Spotarr".
4. **Otherwise**: **Show Notification** "Not sent to Spotarr", with Contents of URL as its body.

</details>

## 🤖 Ask an AI assistant

Spotarr answers MCP (Model Context Protocol) clients at `/mcp`, with three read-only tools: `list_shares`, the History, filterable by genre, keyword, text and Summary, each Candidate with its TMDB genres, keywords, rating, overview and whether it was added; `list_genres`, the genres the filter accepts; and `list_keywords`, the TMDB keywords it accepts ("based on novel or book"). An assistant like Claude can then pick "a comedy for tonight" among what you shared.

Give your MCP client the MCP URL from Spotarr's Settings → Access (`http://umbrel.local:3838/mcp?token=…` on Umbrel). The token is in the URL because some MCP clients send no header of ours; it only reads, and the API refuses it. Regenerate it there if it leaks: the old URL stops working at once.

## 🔌 Use it from another app

Another app can use Spotarr as its identification tool, with the API token (Settings → Access) in `Authorization: Bearer …`. Each call is a JSON `POST` to `/api/spotarr.v1.SpotarrService/<Name>`:

- `CreateShare` with a `url` sends a link and answers at once; `GetShare` with its `id` says when the Identification ends, and what it found.
- `ListCandidates` gives the whole history in one light answer: every title found, once each, with the Share it comes from, then the Shares that found nothing or are still identifying.
- `RetryIdentification` and `DeleteShare` do what the Share's page does.

Seerr is not needed for this: the app adds the titles itself.

## 🛠️ Develop

```
pnpm install --frozen-lockfile
pnpm dev:setup   # once: fills ./data from .env and prints the API token
pnpm dev         # the service on :3000, the web UI on http://localhost:5173
pnpm check       # the whole gate: lint, contract, generated code, types, tests
```

Needs [pnpm](https://pnpm.io) (its version comes from `package.json`), [Bun](https://bun.sh) (`.bun-version`), and `brew install ffmpeg yt-dlp`. `pnpm check` enforces the conventions (Biome with the plugins in `lint/`), [AGENTS.md](AGENTS.md) holds what no check can, and the vocabulary is in [GLOSSARY.md](GLOSSARY.md).

| Path | Role |
| --- | --- |
| 📜 `packages/contract` | Protobuf contract of the API, generated TypeScript |
| 🎨 `packages/design-tokens` | Design tokens, generated CSS variables |
| ⚙️ `apps/server` | The service: Hono on Bun, Connect-RPC, SQLite |
| 🖥️ `apps/web` | The web UI: React, TanStack Router and Query, Tailwind |
| 📱 `shortcuts` | The iOS Shortcut and the script that builds it |
| 🧭 `docs/adr` | Architecture decisions |

Three documented workarounds: Connect-RPC is mounted inside Hono through a small adapter ([ADR 0001](docs/adr/0001-connect-rpc-mounted-in-hono.md)), Kysely talks to `bun:sqlite` through an in-house dialect ([ADR 0002](docs/adr/0002-kysely-over-bun-sqlite-with-custom-dialect.md)), and an Instagram photo post, which yt-dlp cannot read, is read from the Open Graph tags of its public page (`apps/server/src/integrations/instagram/post.ts`): its caption, its author and its first picture only.

Roadmap: [milestones](https://github.com/mathieuletyrant/spotarr/milestones) and the [project board](https://github.com/users/mathieuletyrant/projects/1).

## 📄 License

[MIT](LICENSE).
