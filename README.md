# 學習好好玩 · Learning is Fun

Mobile-first learning portal for [learningisfun.net](https://learningisfun.net/). It is the front door to a set of educational games for Hong Kong primary students.

## Public URLs

| Page | URL |
| --- | --- |
| Portal | https://learningisfun.net/ |
| whereami | https://learningisfun.net/whereami |
| dog | https://learningisfun.net/dog |
| cat | https://learningisfun.net/cat |
| bird | https://learningisfun.net/bird |
| fish | https://learningisfun.net/fish |
| 3dspelling | https://learningisfun.net/3dspelling |

## How it works

This is a Cloudflare Worker (`learningisfun`).

- `/` and the portal's own static files are served from `public/` (built into `dist/`).
- `/whereami`, `/dog`, `/cat`, `/bird`, `/fish` and `/3dspelling` are reverse-proxied by `src/index.js` to the existing game Workers at `https://<game>.chanplanet.workers.dev`.
- The path prefix is stripped before forwarding. Root-absolute URLs in HTML, CSS, JS and JSON are rewritten to stay under the game prefix, and each proxied page gets a `<base href>` plus a small runtime shim that keeps URLs built at runtime (fetch, XHR, images, audio, links) under the prefix.
- The shim also stops failed third-party scripts, such as the Cloudflare Web Analytics beacon that the zone injects, from triggering a game's own "could not be loaded" error when a content blocker blocks them.
- Share links inside the games are rewritten to the `learningisfun.net/<game>` URLs.

The game Workers themselves are separate projects and are not changed by this repo.

## Local development

```sh
npm install
npm run build
npm run dev
```

## Deploy

```sh
npm install
npx wrangler login
npm run deploy
```

`wrangler.jsonc` attaches the custom domains `learningisfun.net` and `www.learningisfun.net`.
