# TOTEM (MVP)

Offline-first training PWA. Plain static files, no build step, no server code. Personal details stay on the phone in `localStorage` key `totem.me`.

## Run locally
    cd totem && python3 -m http.server 8765
    open http://localhost:8765/

## What's inside
- `index.html`, `styles.css`, `js/app.js`, `js/me.js`, `js/breath.js`, `js/cleanfood.js`, `js/posture.js`, `js/intensity.js`, `js/schedule.js`, `js/hold.js`: the app (Today, Daily Science Tip, Schedule & Split, Tomorrow pack list, Train, Posture check-in, Pro Finishers, Eat, Clean Food guide, Smart Timing, Simple / Pro mode, rest timer, hold timer, guided breathing, Focus, Settings, backup). Reloading (pull-to-refresh, manual reload, or a service-worker update) stays on the tab and Eat / Progress sub-view you were on, including when an installed PWA reloads `start_url` or the original shortcut URL.
- `data/plan.json`: **the synced plan**: meals, phase timings, shop items, tips, sessions, week plan, quotes
- `js/plan.js`: exercise metadata and calibration seeds, plus a bundled fallback copy of sessions, week plan and quotes
- `js/library.js`: every exercise: name, muscles, cues and, where there is one, its GIF. A gym lift also has `simple` and `pro` (`sets` and `how`, the app shows the one for the current mode) and `home` (the id of its swap for days away from the gym)
- `js/figure3d.js`: the 3D body and its lifts (`LIFTS`). `js/figure.js` puts it on the screens. `body/` holds its shape, skin, builds and open hands
- `loops/`: compressed loop GIFs, shown when an exercise has no lift in `LIFTS` yet or the phone has no WebGL 2
- `art/`: the source drawings: `<id>-start.jpg` and `<id>-end.jpg` (864×1152) for every loop. Not cached by the phone
- `tools/`: `build_sw.py` (cache version), `make_loop.py` (drawings → GIF), `add_exercise.py` (new exercise in one command), `lifts.html` (every body animation on one page, for checking by eye)
- `sw.js`: offline cache (relative paths, so it works under `https://<user>.github.io/<repo>/`)
- `manifest.webmanifest`: install to the Android home screen, with Today, Tomorrow and Train shortcuts

Data is stored in `localStorage` on the phone. Settings → Backup has **Back up to Google Drive** (one `totem-backup-YYYY-MM-DD.json` file, shared through the Android share sheet, or downloaded if file sharing isn't supported) and **Restore from backup** (validates the file, shows its date and session/set counts, keeps a safety copy so the restore can be undone). The Today screen nudges after 7 days without a backup. Backup files carry `backupVersion` (currently 1); older exports without it are still read.

Note: saving to Drive is manual (share sheet). Automatic background sync to Google Drive would need a Google Cloud OAuth client set up with the owner's Google account.

## Go live on GitHub Pages
1. Create a GitHub account (free).
2. Create a public repo (for example `totem`) and push the contents of this folder to the `main` branch root.
3. Repo Settings → Pages → Source: Deploy from a branch → `main` / root.
4. Open `https://<user>.github.io/totem/` in Chrome on Android → menu → Install app.

When app files change (anything except `data/`), rerun `python3 tools/build_sw.py` so the service worker cache version updates.

## How to update the plan

Meals, shop items, tips, sessions, week plan and quotes come from **`data/plan.json`**. Personal name, height, weight, gym, shops, shift times and bed times live on the phone in `totem.me` (Settings → My details). The public plan keeps a generic example rota and "Your supermarket".
The app fetches it network-first every time it opens or comes back online, and falls back to the cached copy offline.
A plan edit needs **no** service-worker bump and no code change.

1. Edit `data/plan.json` (keep it valid JSON; keys starting with `_` are notes and are ignored).
2. Set `"updated"` to today's date (`YYYY-MM-DD`). It shows as "Plan updated …" at the bottom of Eat and Shop.
3. Check it parses: `python3 -m json.tool data/plan.json > /dev/null`
4. Commit and push to `main`:
   `git add data/plan.json && git commit -m "plan: <what changed>" && git push`
5. GitHub Pages redeploys in about a minute. The phone gets it next time TOTEM opens with signal.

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
- `prep`: Tomorrow tab supplements (`when`: always / train / legs / nobicarb) and kit lists by session family (`gym`, `home`, `ferry`, `core`, `deload`, `rest`).
- `sessions`, `weekPlan`: training sessions (exercise ids must exist in the app's library or the session is ignored) and the session for each weekday.

Things that stay on the phone and are never touched by a plan push: logged sessions, working weights, settings,
the rota anchor, week swaps, day-type overrides, tomorrow session switches, shop ticks and rough days (`localStorage` key `totem.v1`). Tomorrow pack ticks live under `totem.pack.YYYY-MM-DD` (tomorrow’s date) and reset when the date rolls over. Workout time and bedtime live under `totem.timing`. Daily Smart Timing ticks live under `totem.timing.ticks.YYYY-MM-DD`. Breathing cue prefs live under `totem.breath`. Posture check-in areas, stature, and daily drill ticks live under `totem.posture`. Pro Finishers unlock, the baseline-form check, and daily finisher ticks live under `totem.intensity`. Schedule & Split choice and the flexible queue pointer live under `totem.schedule`. Personal details (name, height, weight, gym, shops, rota, shift times and per-shift bed times) live under `totem.me`. Settings → My details can edit them, export `totem-me.json`, or import that file (or a private plan file with the same personal fields).

## Tomorrow
Open the **Tomorrow** tab in the evening. It shows the next session (with target sets, reps and weights from your logs), the food to pack, and the supplement and kit checklist. Switch tomorrow’s session — for example Home 1 legs, Home 2 push, or Rest day — and the food and supplements update with it. Tick items as they go in the bag; when every box is ticked the screen shows **Ready for tomorrow**.

## Simple Mode and Pro Mode
The header has a one-tap **Simple | Pro** switch. The choice is saved in `localStorage` as `totem.mode` (default **Pro**) and updates the screen immediately.

- **Pro** is the full TOTEM view: complete sessions, history weights, Tomorrow pack list, meal plan, macros and supplement checklist.
- **Simple** is for low-energy days. Today offers a **15–20 min Express** session taken from that day’s planned workout (3–4 moves, 2 sets). Train is the same workout screen in both modes. Eat and Tomorrow show protein plus the core daily supplements. Extra detail stays one tap away. An Express session still saves to history and counts as showing up; it is labelled Express. The **Simple | Pro** switch is hidden on Train.

Switching mode never reloads the page and does not wipe a session in progress.

## Smart Timing
Eat (Pro) shows clock-time windows built from one clock: the rota. Training time is the `train` slot of that week in `totem.me`, and bedtime is the per-shift bed time stored there (defaults 21:00 on earlies, 01:30 on lates, 23:00 on the week off). Bed times can be changed in Settings → My details. A training time set for one day with **Adjust day** always wins. Other schedule patterns still use the two anchors, **Workout** and **Bedtime**. The last coffee is 9 hours before bed, and a strong pre-workout scoop needs 13 ([Gardiner and colleagues, 2023](https://pubmed.ncbi.nlm.nih.gov/36870101/)), so caffeine is offered before training only when it fits. Bicarb shows on legs days only, up to three days a week, always with its sodium warning. Training days also add pre-workout carbs, optional collagen + vitamin C, and intra-workout fuel on legs or sessions over 60 min. Rest days keep fish oil + D3 with a fat meal, protein pacing, pre-bed slow protein, and the any-time habits (creatine, magnesium).

Today shows a compact **Daily Science Tip** that rotates by date, with a tap-to-expand Why note.

Today shows the next timing window. Tomorrow lists the next day’s cues. Simple Mode keeps a single Next Up cue, with one tap to expand the full timeline. Tap a window for a short Why note. Tick windows as you go; ticks are stored per date.

The shift rota itself is set on the phone: Settings → Shift rotation sets the anchor week, and it rolls each Monday
Earlies → Lates → Week off. "This week is" on the Eat tab swaps a single week.

## Schedule & Split
Today keeps a concise daily brief at the top: greeting plus the day-state badge (`Earlies`, `Day Off`, `Unavailable`, or `Adapted · 17:30`). **Change schedule**, **Adjust today**, and **Edit past day** now live in Settings (top-right gear). Today and Tomorrow stay free of schedule-change clutter. Train no longer shows a Schedule pill, so the shift pattern cannot be changed between sets. Out of the box the schedule stays on **Shift Rotation (2 on / 1 off)** with the existing Home / Ferry / Gym week. The picker can switch to:

- **Shift Rotation:** keep the **2 on / 1 off** week cycle, or pick **2 on / 2 off**, **4 on / 4 off**, or **Custom** (`Days on` / `Days off` from 1–28 plus a cycle start date). On days use short sessions; off days use gym sessions. Meal and Tomorrow Prep cues follow work days vs off days. Shift clock times come from My details.
- **Standard Weekly:** Full Body (3-day, Mon / Wed / Fri), Upper / Lower (4-day, Mon / Tue / Thu / Fri), or Push / Pull / Legs (3-day or 6-day). Training days can be toggled.
- **Flexible · Next Session Up:** no fixed weekday. Today and Train show the next session in the chosen split. **Mark session done → Advance queue** moves the pointer on, and any session can be picked or skipped. Tomorrow Prep then packs for **Flexible: Next Up**.

The choice and queue pointer live under `totem.schedule` and travel with the Google Drive backup.

Schedule and day sheets are pocket-proof: tapping a pattern, split, day type, or time only stages a draft. Closing the sheet discards those taps. **Adjust day** writes only on **Apply to day**. **Schedule & Split** writes only on **Save schedule**, and a pattern, split, or rotation change needs a second **Confirm schedule change** tap. **Log / Alter Completed Day** writes only on **Save**.

**Adjust day** (from Settings → **Adjust today**, or **Edit past day**) can mark Normal, Got a Day Off, or Unavailable / Off Grid, and can set that day’s training time. Live Today times must be from now onward; tomorrow and past days can use any time. A chosen time rebuilds Smart Timing around a pre-workout meal, bicarb/salt cue, the session, and a post-workout meal. **Edit past day** lets you correct a completed day. Day overrides live in `totem.schedule` and travel with the backup.

## Clean Food
Eat has two pills: **Plan** (the existing meal plan) and **Clean Food**. The choice is saved with the rest of the tab state in `totem.nav` / `sessionStorage`, so a pull-to-refresh stays on Clean Food.

- **Simple Mode:** Cook / Cold / Skip oil swaps, three zero-thought meal builders, and a 3-point UK supermarket label check.
- **Pro Mode:** tap-to-expand Why? notes on oils and staples, plus four 10–20 min shift-prep templates with steps and a packing tip.

The notes are general kitchen guidance, not medical or dietetic advice.

## Alignment & Posture Check-In
Progress has a compact **Progress | Posture** toggle. Progress is the default. Posture holds the Alignment & Posture Check-In. The choice is saved with the rest of the tab state in `totem.nav` / `sessionStorage`, so a pull-to-refresh stays on Posture.

Toggle the areas that feel tight, stiff, or in need of attention. TOTEM then builds a short corrective warm-up. Daily ticks reset each day. Selections live under `totem.posture` and travel with the Google Drive backup.

- **Simple Mode:** a 3–5 min Quick Reset with the top 3–4 drills, clear rep or hold targets, and checkboxes.
- **Pro Mode:** full Check-In toggles, optional Stature & limb proportions setup cues, and tap-to-expand Why + Form cue plus DIY / Equipment notes on every drill.

When one or more areas are selected, Train shows a single compact cue (`Posture warm-up: 3 drills ready →`) that jumps to Posture inside Progress.

The notes are general mobility and movement-prep guidance, not medical or diagnostic advice. Stop if you feel sharp pain, pinching, or numbness, and see a physio or GP for persistent pain or injury.

## Finishers (Lengthened Partials & Rest-Pause)
Train is one workout screen in both Simple and Pro. The header **Simple | Pro** toggle is hidden on Train and stays available on Today, Tomorrow, Eat, and Progress. Before a session starts, Train opens on the body map and today’s workout start card. The rough-day count lives on Progress. The **Rough day?** card and the collapsed **Finishers (optional) ▾** row sit at the bottom of Train. Tap Finishers open, tick **Baseline form and control are solid**, then unlock.

When unlocked, eligible exercises show small tap-to-expand badges:
- **+ Partials** on safe stretched-position moves (heel-elevated or deep squats, leg press, calf raises, RDLs and hamstring curls, machine presses, rows and pulldowns, overhead extensions). Never on unspotted heavy axial free-weight lifts such as the barbell squat.
- **Rest-Pause** on suitable machine, cable, dumbbell, and bodyweight finishers, with a 15 s mini-rest countdown inside the cue.

Each expanded cue has a **Finisher logged today** tick. Ticks reset each day. Unlock state and ticks live under `totem.intensity` and travel with the Google Drive backup.

Final set only — never trade joint control for extra reps. These are general training cues, not medical advice.

## The moving body: add or change a lift

During a set (Today and Train), on an exercise's card and in its how-to sheet, the 3D body does the exercise. `LIFTS` in `js/figure3d.js` holds one entry per exercise id:

- `cam`: where to look from. `turn` in degrees (0 = facing you, 90 = facing right, 180 = back), `dist`, `at` (what to look at), `tilt`.
- `tempo`: `[a, b, c, d]` in seconds: first key to last, hold, back to the first, hold. `up: true` means the first part is the lifting part.
- `keys`: two or more body positions along the rep. `loop: true` makes them go round and round instead of there and back (the walks).
- `kit(o, sk, B)`: draws the bar, bench or cable for this moment. Use the hands' real positions (`gripAt`), so it fits every build.

A position says where the hips, hands and feet are and the joints follow. 1 unit is 10 cm, x is the figure's left, y is up, z is forwards, the floor is `GY`.

- `hips` moves the pelvis. `pelvis`, `spine` and `head` are `[nod, turn, lean]` in degrees.
- `arm` (both, mirrored) or `armL` / `armR`: a hand on something is `at` (centre of the fist), `bar` (the direction from the thumb to the little finger) and `elbow` (which way it points). A free arm is `dir` and `fore`, the directions of the upper arm and forearm, with an optional `bar`. `shrug` lifts the shoulder, `reach` pulls it back. `soft: 1` lets an arm that is told to reach too far straighten gently.
- An open hand flat on something: `at` (under the middle of the palm), `palm` (the way it faces) and `fingers` (the way they point). `palm()` writes this for the floor. The lift also needs `hands: "LR"` (or `"L"` / `"R"`), which swaps the fists for open hands.
- `leg` or `legL` / `legR`: `at` (the ankle), `knee` (which way it points), `foot` (`[pitch, turn out, tilt]`) and `toe` (how far the toes bend up). `stand()` and `step()` write these for you, `stride()` writes a whole walk and `board()` a straight plank.
- `hold: 1` moves the body to the hands on a build whose arms are too short to reach the bar or the floor. `rest: 1` lays the back or the seat on the mat on every build. Both are worked out once per body, then the rep moves smoothly between the keys.

To check one, serve the repo and open `/tools/lifts.html`: it shows them all moving, on every build and colour scheme. Then run `python3 tools/build_sw.py`.

## Exercise drawings: fix one or add one

Each loop is two line-art drawings (start and end position, 864×1152 portrait, white lines on black, no words) that
`tools/make_loop.py` holds, cross-fades, holds and fades back into a small GIF (same timings and compression for every loop).
The drawings were made with the image generator from a text brief plus the previous frame as the reference, then cleaned with Pillow. `make_loop.py` drops any teal, because the app lights the muscles itself from `js/library.js`. A drawing can never light the wrong one.

### Form cues for every drawing
Before drawing (new or fixed), write the key form cues into the image prompt for both frames: joint angles, spine position, feet, and where the elbows and knees go. Ask for one fixed camera for both frames. Leave out highlights and words, and make the pair clearly show both the fully stretched position and the squeeze. Check both frames against those cues (and limb counts) before building the loop.

### Add a new exercise (one command)
1. Make the two drawings in the same style, following the form cues above, and save them somewhere as JPG/PNG.
2. Run, from the repo root (needs Pillow and gifsicle):

       python3 tools/add_exercise.py --id cable-row --name "Seated cable row" --equipment "Cable machine, V-handle" \
         --cue "Sit tall, chest proud." --cue "Pull the handle to your belly button." --cue "Pause, then control the return." \
         --feel "Mid-back and lats." --section compound --area back --main lats,upper_back --helpers biceps,rear_delts,forearms \
         --group pull --type load --step 2.5 --seed 40 --rest 90 \
         --start cable-row-start.jpg --end cable-row-end.jpg

   That saves the art to `art/`, builds `loops/cable-row.gif`, adds the entry to `js/library.js` (name, equipment, `section`, `area`, `muscles`, cues, feel; `--section` is warmup/compound/isolation/stretch, `--area` is legs/chest/back/shoulders/arms/core/calves; `--main` and `--helpers` are comma-separated muscle ids, see below; a cue card with the same id in EXTRAS is removed) and
   `js/plan.js` META (group, `type` = load/reps/time, `step`, `seed`, `rest`; add `--per-hand` for dumbbell pairs), and re-runs `build_sw.py`.
3. To put it in a workout, add `{"id": "cable-row", "sets": 3, "lo": 8, "hi": 12}` to a session in `data/plan.json` (same shape as the other items there).
4. `git add -A && git commit -m "add cable row" && git push`. Phones get it next time TOTEM opens with signal (close and reopen once).

By hand it is the same three things: image pair in `art/`, `python3 tools/make_loop.py <id>`, one entry in `js/library.js` and one line in `js/plan.js` META, then `python3 tools/build_sw.py`.

### Muscle ids for the body map
`js/muscles.js` is the muscle catalogue: `chest, front_delts, side_delts, rear_delts, biceps, triceps, forearms, abs, obliques, traps, upper_back, lats, lower_back, glutes, quads, hamstrings, adductors, hip_flexors, calves, shins`.
Every exercise lists them as `"muscles": {"main": [...], "helpers": [...]}` (on the entry in `js/library.js`, or inline in `EXTRAS` in `js/plan.js` for cue cards). Main muscles light bright on the Train tab body map, helpers light dim, and tapping a muscle lists every exercise that has it as main (or helper).
`--main` is required (at least one id); `--helpers` is optional. The ids are data only: the drawing lives in `js/bodymap.js`, so a 3D model can replace it later without touching the exercise data. Run `python3 tools/check_muscles.py` to check every exercise has valid ids.

### Fix a drawing that has a mistake
1. Look at `art/<id>-start.jpg` and `-end.jpg` at full size. Check limbs (two arms, two legs, two shoes), one of each piece of equipment, and that the end pose really is the exercise.
2. Redo the bad frame with the image generator, giving the good frame (or the old one) as the reference, and ask for the same style and exact limb counts. Put the form cues in the prompt too (see above), and check the result against them. Fix any labels in Pillow rather than trusting generated text.
3. Overwrite the file in `art/`, run `python3 tools/make_loop.py <id>`, open `loops/<id>.gif` and check both ends, then `python3 tools/build_sw.py`, commit and push.

## Hold timer
Timed exercises (plank, side plank, hollow hold, wall sit, stretches, and any other seconds target) show a **Hold timer** on the active set card, next to the seconds stepper. The card has a remaining-time readout, a progress ring, **Start / Pause**, and **Reset**. Per-side holds such as Side plank cue **Left side**, then a 5s **Switch sides**, then **Right side** before the set is complete.

**Auto: On / Off** is saved in `localStorage` key `totem.hold`. With Auto on, Start runs Get ready (5s) → hold → auto-log → rest → Get ready for the next set (5s), or a 10s prep for the next exercise with **Start now** / **Pause**. With Auto off, Start / Pause runs the hold and hands control back so you can tap how it felt.

A small **Sound / Muted** chip keeps the cues subtle. Audio and vibration are skipped if the phone blocks them.

Bodyweight, timed, core, and mobility moves use **Easy / Spot on / Tough** and hide weight steppers. Loaded lifts keep kg controls and **Too light / Spot on / Too heavy**. A few bodyweight moves that can take extra load show a quiet **+ Add weight** toggle.

## Rest timer
The set card shows what you did last time on the same set, for example **Last time 18 kg × 10**, so there is a number to beat. Logging a set (tapping the effort buttons) starts a rest countdown in a **Rest card** in the session view, directly under the logged sets and above the next-set inputs. The card has a large circular progress ring with "REST" and big digits, the next set's target and exercise name, a row of rounded −15s / pause / +15s buttons and a full-width Skip rest. When rest is over the ring fills teal and shows a big **GO** (subtle pulse) with a Done button.
If the card is scrolled out of view, or you are on another tab, a small floating pill ("⏱ 1:24", or "⏱ GO") appears bottom-right; tap it to jump back to the card. When a rest starts, the card is scrolled into view.
Defaults by library section: Compound 2:00, Isolation 1:15, Warm-up and stretch 0:30. Heavy low-rep compounds are longer: barbell squat 3:00; weighted dip, romanian deadlift, barbell row, pull-up and wide-grip pull-up 2:30 (`REST_HEAVY` in `js/app.js`).
Using −15s / +15s remembers the new length for that exercise in `localStorage` key `totem.rest` (`{ mute, asked, byEx }`). The session screen shows the rest for the current exercise with a Reset chip, and Settings → Rest timer sound lists and resets remembered rests and mutes the beep.
The running timer is stored under `totem.rest.run` as an end timestamp, so a reload or a hidden tab shows the right remaining time (or GO). While it runs the app asks for a screen wake lock, and, if notification permission is granted, asks the service worker to show a notification at the end. The first time a timer runs, a small question inside the card asks once whether to allow notifications. During rest, **Breathe through rest** opens Between-Set Recovery breathing without stopping the rest countdown.

## Guided breathing
During a live session, Train shows the current exercise, a live **time into workout** clock, and one **Breathe** button. It opens **Breathing**: a select wheel of the guided protocols, plus **Log a rough day**. The option best suited to the current workout sits at the top, labelled **Recommended** / **Best for this workout**. Start launches the pacing ring, phase text (`Inhale` / `Hold` / `Exhale`), countdown, and Start / Pause / Reset. Today still opens guided breathing from its compact card. Three safe protocols:

- **Set-up breath** (~50s): 4s inhale / 2s brace hold / 4s exhale before a heavy set.
- **Between-Set Recovery** (~1 min, or fitted to the rest timer): 4s nasal inhale / 7s slow exhale.
- **Stamina & Mental Grit** (2–3 min, Pro): box breathing `4-4-4-4`, or a 4s in / 8s out slow-exhale cadence.

Simple Mode offers Set-up breath and Between-Set Recovery only. Pro Mode also lists Mental grit as box breathing or slow exhale. The panel always shows a safety note: seated or safe standing space only; stop if dizzy; never while driving or in/near water; no forced hyperventilation. Optional gentle vibration and a soft tone mark each phase change.

## Rough days
TOTEM rewards showing up on rough days. After a session is logged (Express counts), tap **That was a rough day** in Pro Mode or **Showed up today** in Simple Mode. Pro Mode can add a one-line note. Today and Progress show how many rough days you have shown up for, and the sessions kept this rota (for example 17 of 18). Planned rest and unavailable days never count against it, and a make-up session fills a gap. Pro Progress also lists them. The log lives in `totem.v1` as `callus` and is included in Google Drive backups. The app says "rough day", not "hard day", because "hard" already means a legs day.
