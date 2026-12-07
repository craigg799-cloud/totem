# TOTEM (MVP)

Craig's offline-first training PWA. Plain static files, no build step, no server code.

## Run locally
    cd totem && python3 -m http.server 8765
    open http://localhost:8765/

## What's inside
- `index.html`, `styles.css`, `js/app.js`: the app (Today, Train, rest timer, Settings, backup)
- `js/plan.js`: sessions, calibration seeds, ferry and knees-over-toes deload sessions, quotes
- `js/library.js`: the 31 exercise loops (generated from `exercises/exercises.json`)
- `loops/`: compressed loop GIFs
- `sw.js`: offline cache (relative paths, so it works under `https://<user>.github.io/<repo>/`)
- `manifest.webmanifest`: install to the Android home screen, with Today and Train shortcuts

Data is stored in `localStorage` on the phone. Use Settings → Export backup to save a JSON file.

## Go live on GitHub Pages
1. Create a GitHub account (free).
2. Create a public repo (for example `totem`) and push the contents of this folder to the `main` branch root.
3. Repo Settings → Pages → Source: Deploy from a branch → `main` / root.
4. Open `https://<user>.github.io/totem/` in Chrome on Android → menu → Install app.

When files change, rerun `python3 ../totem-tools/build_sw.py` so the service worker cache version updates.
