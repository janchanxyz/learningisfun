# Path routing plan

The portal homepage stays at https://learningisfun.net/. Game cards use these public URLs:

| Game | Public URL |
| --- | --- |
| whereami | https://learningisfun.net/whereami |
| dog | https://learningisfun.net/dog |
| cat | https://learningisfun.net/cat |
| bird | https://learningisfun.net/bird |
| 3dspelling | https://learningisfun.net/3dspelling |

## Why a reverse proxy is not enough yet

The existing games are separate Workers. They load files from root-absolute URLs such as `/assets/...`, `/favicon-32.png`, and `/css/style.css`.

If `https://learningisfun.net/bird` only proxied to the current bird Worker, the HTML might load, but the browser would then request `https://learningisfun.net/assets/...`. Those requests would hit this portal, not the bird app.

Path hosting will work only after each game is served under its own prefix, for example `/bird/assets/...`, or after the games are rebuilt with a matching base path.

The existing whereami, dog, cat, bird, and 3dspelling apps are not edited in this portal repo. Their own URL updates come later.

## What this repo does now

`src/index.js` is a small Worker router:

- `/` and the portal assets stay on this Worker.
- `/whereami`, `/dog`, `/cat`, `/bird`, and `/3dspelling` are reserved.
- Those prefixes currently return a Traditional Chinese "not wired yet" page with HTTP 501.
- The router does **not** proxy to the existing game Workers.

## Later work

1. Give each game a path prefix, or rebuild it so asset URLs stay under `/<game>/`.
2. Replace the 501 placeholder in `src/index.js` with the real handoff.
3. Attach `learningisfun.net` to the `learningisfun` Worker when ready.
