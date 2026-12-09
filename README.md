# TOTEM (MVP)

Craig's offline-first training PWA. Plain static files, no build step, no server code.

## Run locally
    cd totem && python3 -m http.server 8765
    open http://localhost:8765/

## What's inside
- `index.html`, `styles.css`, `js/app.js`: the app (Today, Train, rest timer, Settings, backup)
- `data/plan.json`: **the synced plan**: meals, phase timings, shop items, tips, sessions, week plan, quotes
- `js/plan.js`: exercise metadata and calibration seeds, plus a bundled fallback copy of sessions, week plan and quotes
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

When app files change (anything except `data/`), rerun `python3 tools/build_sw.py` so the service worker cache version updates.

## How to update the plan

Everything Craig sees on Eat and Shop (and the training sessions, week plan and quotes) comes from **`data/plan.json`**.
The app fetches it network-first every time it opens or comes back online, and falls back to the cached copy offline.
A plan edit needs **no** service-worker bump and no code change.

1. Edit `data/plan.json` (keep it valid JSON; keys starting with `_` are notes and are ignored).
2. Set `"updated"` to today's date (`YYYY-MM-DD`). It shows as "Plan updated …" at the bottom of Eat and Shop.
3. Check it parses: `python3 -m json.tool data/plan.json > /dev/null`
4. Commit and push to `main`:
   `git add data/plan.json && git commit -m "plan: <what changed>" && git push`
5. GitHub Pages redeploys in about a minute. Craig's phone gets it next time he opens TOTEM with signal.

Where things live in `data/plan.json`:
- `meals`: each meal's name, kcal, protein, description and `uses` (shop item id → amount per portion). `{rub}` is replaced by this week's rub.
- `mains`: lunch and dinner for each weekday. `@mince` = this week's pick from `rotation.mince`.
- `rotation`: lists that step on one place every Monday (`rub`, `mince`).
- `evening`: which evening meal on chicken days vs other days.
- `phases.earlies | lates | off`: `shifts` per weekday, `slots` (id, time, label, meal, `where`, `when`: train/legs), and `byDay` patches per weekday (a time string, an object of fields, or `null` to drop the slot).
- `batch`: batch-cook steps by weekday.
- `items`: shop items (`aisle`, `unit`, `pack`, `packLabel`, `topup`, `note`, `protein` per unit for meat and fish). `staples` adds fixed weekly amounts.
- `tips.eat` / `tips.shop`: one shows per day, rotating.
- `training.trainDays` / `legDays`: which sessions get the training drink and bicarb.
- `sessions`, `weekPlan`: training sessions (exercise ids must exist in the app's library or the session is ignored) and the session for each weekday.

Things that stay on the phone and are never touched by a plan push: logged sessions, working weights, settings,
the rota anchor, week swaps, day-type overrides and shop ticks (`localStorage` key `totem.v1`).

The shift rota itself is set on the phone: Settings → Shift rotation sets the anchor week, and it rolls each Monday
Earlies → Lates → Week off. "This week is" on the Eat tab swaps a single week.
