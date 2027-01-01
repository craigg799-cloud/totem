# The public app

A separate entry from the owner's own TOTEM. It starts with nothing saved, asks its own questions and keeps its own data.
Plain HTML, CSS and JavaScript: no framework, no accounts, no outside requests.

## Run it

    python3 tools/build_public.py --serve      # builds dist/ and serves it at http://localhost:8770
    cd public && npm test                      # needs Node 20 or newer, nothing to install

Opening `public/index.html` straight from the repo won't work. The app shares the 3D figure, fonts and icons with the main app, and the build puts them together in `dist/`.

## Put it online

Any static host works. On Cloudflare Pages or Netlify, connect this repo and set:

| Setting | Value |
|---|---|
| Branch | `main` |
| Build command | `python3 tools/build_public.py` |
| Output (publish) directory | `dist` |

Then put the address the host gives you in `public/js/settings.js`, as `address`. That's the only place it's written. When the real domain arrives, change that line.

Phones keep saved data per address, so people on the old one have to bring their log across. Leave the old address running: once `address` changes, anyone who opens it sees a card with the three steps.

**Never host it under the same address as the owner's own app.** They wouldn't touch each other's data, but phones treat one address as one app.

`_headers` keeps the site out of search engines until launch. Take the `X-Robots-Tag` line out on launch day.

## Before launch

`python3 tools/build_public.py --launch` lists everything that's left to do and stops until there's nothing on the list. Most of it is getting the health content read. Until that's done, the first screen and Settings say it's a test version, and that goes by itself once the last name is in. To get the names:

1. `node tools/review_pages.mjs ~/Desktop/for-review` makes pages to print or save as PDFs: one each for the dietitian or pharmacist, the physio or coach, and the GP, nurse or pharmacist. There's also a list of allergens to check against labels, the recipes to cook, and a page for testers. They're made from the app's own files, so they always match it.
2. Make the changes they ask for, and run the tests.
3. `python3 tools/sign_off.py coach "Their Name, registration number"` puts their name and the date in. With nothing after it, it lists what's still waiting.

## Rules

- Everything saved on a phone goes through `js/keys.js`, so it starts with `tp.`. Nothing in here reads or writes the owner's keys.
- Nothing personal in any file.
- Paid features sit behind a switch in `js/settings.js`. All of them are off, and there's no payment code.
- Every safety number lives in `js/safety.js`.

## What's where

- `js/settings.js`: address, name, Plus switches. `js/stage.js`: whether it still calls itself a test version, which the build decides
- `privacy.html`: the privacy page, which has no code on it. Its words have to match the ones in `js/screens/settings.js`, and a test checks. Have someone who knows data protection read it before the app stores see it
- `js/profile.js`: the profile and goal. `js/schemas.js` says what a record must look like, `js/schema.js` checks it
- `js/log.js`: sessions, weigh-ins, taps and check-ins, in IndexedDB. Each save goes through a small queue first, so a crash can't lose it. If a phone is slow to open the database, the app starts anyway and the log arrives when it does
- `js/engine/`: the engine, in small files with no screens in them. `person.js` puts what's saved into one "person", `numbers.js` does body-fat, category and food targets, `goal.js` decides how to eat and holds every safety stop, `strength.js` has the strength lines
- `js/engine/weight.js`: the weekly weight check, and what it does to calories. `js/engine/flags.js`: red flags and their words. `js/care.js` looks for them after anything that could raise one, and puts food back up when it should
- `js/data/skills.js`: the five skill trees. `js/engine/skills.js` has the pass rule and the short practices, and `js/screens/skills.js` the ladders
- `js/engine/track.js` and `js/screens/track.js`: the Bodybuilder track, which opens at Elite. `js/poses.js` has the six poses the figure can hold
- `js/rank.js`: their level, Totem and milestones right now. The rules are in `js/engine/levels.js`, and `js/totem.js` draws the blocks
- `js/checkin.js`: the weekly check-in without its screens. `js/engine/review.js` decides when it's due and what went up, `js/engine/streak.js` counts weeks kept, and `js/engine/checklist.js` writes the week's list. Habits are in `js/data/habits.js`
- `js/state.js`: reads the stores into the one picture every screen works from
- `js/engine/today.js`: which session is next, and what kind of day and week it is. `js/engine/progress.js`: what to lift next time, and how an easy week works. `js/engine/ramp.js`: warm-up sets. `js/engine/records.js`: personal bests, which only count when they're clean. `js/engine/week.js`: deals the queue out over the next seven days. `js/engine/timeoff.js`: rotas, days away and coming back after a gap. `js/engine/readiness.js`: what the four daily taps do to today. `js/engine/learn.js`: what the log says about how strong someone is. They all replay the log each time, so nothing about progress is saved on its own
- `js/app.js`: the router, header and tabs
- `js/screens/`: one file for each screen. `today.js`, `ready.js` ("How are you today?"), `session.js` (training), `train.js` (programme and library), `days.js` (the next seven days), `programmes.js` (the list and a page for each), `plus.js` (the one Plus screen), `eat.js`, `list.js` (the shopping list), `progress.js`, `checkin.js`, `wins.js` (the daily habit and the week so far), `totem.js` and `weight.js` (on Progress), `support.js` (who to call, and the red flag messages), `store.js` (the Shop tab), `settings.js`. `words.js` has the phrases they share. `js/timer.js`: rest rings, sound and keeping the screen awake
- `js/data/programmes.js`: the sixteen programmes, as shapes. `js/data/inspired.js`: where five of them come from, and the only file that names anyone. `js/engine/programmes.js` picks one and fills it with exercises that suit the person, `js/engine/loads.js` works out first weights and the steps between them
- `js/data/exercises.js` and `js/data/equipment.js`: the exercise library and the kit list. `js/library.js` picks what someone can do with their kit, level and sore spots, and finds swaps
- `js/lifts.js`: animations for exercises only the public app has, loaded with the figure. The newer ones are in `js/lifts/`, one file for each kind of move, and `js/lifts/tools.js` has the kit and body positions they share. The rest come from the shared `js/figure3d.js`
- `js/onboarding.js`: the questions in order and what saving each one does. `js/screens/onboarding.js` has the screens
- `js/result.js`: the words on the result screen
- `js/chart.js`: the one line chart
- `js/data/breathing.js`: seven breathing sessions and the brace lesson. `js/engine/breath.js` says where a session is at any moment and leaves out held breaths for anyone who shouldn't do them, and `js/screens/breathe.js` has the circle
- `js/engine/sleep.js` and `js/screens/sleep.js`: bedtime worked back from the morning, and help around night shifts
- `js/data/mobility.js`: fourteen follow-along mobility sessions and the moves the library doesn't have. `js/engine/mobility.js` turns one into a timeline and leaves out what a sore joint rules out. `js/screens/mobility.js` plays it
- `js/data/tests.js`: six movement tests. `js/engine/movement.js` scores them, picks two or three drills for the warm-up and says which lifts should wait. `js/screens/moves.js` has "How you move" on Progress
- `js/data/supplements.js`: sixty supplements with an honest verdict on each. `js/engine/supplements.js` says who can't have what and when in the day each one goes. `js/screens/supps.js` has the list on Eat and the ticks on Today
- `js/data/foods.js`: every food, with numbers per 100 g. `tools/make_foods.py` writes it from `tools/foods.txt`, where the names, allergens and packs are typed, and two official food tables, where every number comes from. Nobody types a calorie. `js/engine/foods.js` says who can eat what and writes amounts the way a cook would
- `js/data/recipes/`: the recipes, as plain text. The top of `js/engine/recipes.js` says how to write one. That file adds each one up from its ingredients, makes the lean and building plates, and says who can eat it. The build stops if anyone types a calorie into a recipe. `js/screens/recipes.js` has the list and the page for each
- `js/engine/scan.js`: the scanner's sums. Body points in, a few numbers out, and nothing at all when three takes don't agree. `js/engine/scanflow.js` runs a scan step by step: what to ask for, when a take is good and when it's over. `js/screens/scans.js` shows saved scans on Progress. `js/screens/scan.js` is the live scan: notice, download, level bubble, camera, voice, results. Nothing is kept until they say so, and then it's only numbers
- `js/screens/scantest.js`: the scanner's own test, for ten people on five phones. It's in the testers' menu. `js/engine/scantest.js` decides whether each line held steady. One that doesn't goes in `hideLines` in `js/settings.js`
- `js/scan/camera.js`: the only file that may touch the camera. `js/scan/level.js` reads how far the phone leans, and `js/scan/engine.js` runs Google's model. `tests/privacy.test.js` fails if anything else uses the camera, or if anything anywhere could save, copy or send a picture
- `scan/`: the posture scan's engine, Google's MediaPipe Pose Landmarker, with a README of its own. `js/scan/files.js` downloads it the first time it's wanted (about 16 MB) and keeps it apart, so a new version of the app never fetches it twice. **Google's model isn't in the repo yet.** Run `python3 tools/get_scan_model.py` once and commit what it adds, then run `tests/browser/scanengine.cjs`, which starts the real thing. Until then the build leaves the scan out and everything else works
- `js/screens/health.js`: Health wins, on Progress and in Settings only. `js/engine/health.js` has the sums and the page of facts for a GP, `js/data/health-words.js` every word, and the lines are in `js/safety.js`. Nothing that plans a workout can reach them, and no text in the app may suggest changing a medicine: tests hold both
- `js/screens/past.js`: past check-ins on Progress
- `js/engine/times.js` and `js/screens/times.js`: Today's times on Eat, a day laid out round when someone's up, trains and sleeps
- `js/engine/tape.js` and `js/screens/tape.js`: the tape over time, every part, left against right. `js/engine/build.js`: the build rating, off until `rating` in `js/settings.js` says so
- `js/engine/why.js`: "Why this number?", the calorie target taken apart into lines that add up. `js/data/kitchen.js`: the kitchen guide at the bottom of Eat, with the lines each diet and health tick changes
- `js/diary.js`: the food log, kept in each day's record. `js/engine/diary.js` adds a day up, turns cooked weights back into raw ones and finds recipes that fit what's left. `js/screens/diary.js` has the bars and the "Add food" sheet. It's off for anyone who keeps numbers hidden, and a finished day is checked by `js/care.js`
- `js/shopping.js`: the shopping list for a week. `js/engine/shopping.js` adds up what the meals need in raw weight, rounds it to packs you can buy, puts it in the order of a walk round the shop and remembers what lasts. `js/screens/list.js` is the screen. Prices go in `tools/foods.txt`, after an `@` on each pack. Until nearly everything has one and there's a date for when they were checked, the list shows no total
- `js/engine/meals.js`: plans a week of meals, sizes the plates to someone's numbers and finds swaps. `js/meals.js` keeps the plan, changes it the moment an allergy is added, and plans ahead after a check-in. `js/screens/meals.js` has the week on Eat and "Next to eat" on Today. It's part of Plus (`recipes`)
- `js/screens/feedback.js`: writes a feedback message out in full for the person to share or copy. Put an address in `contact` in `js/settings.js` to add an email button. The app itself never sends anything
- `js/rest.js`: rest times someone has changed, kept for each exercise. `js/data/lines.js`: the sixty daily lines
- `js/figure.js`: draws the bronze figure. `js/top.js` gives the woman her sports top, by swapping a few lines of the shared figure's drawing code as it loads. `js/units.js`: pounds, feet and inches, on screen only
- `js/screens/potential.js`: "Your body, your potential" on Progress. `js/engine/physique.js` works out the body at each stop on the slider, and `js/body.js` reshapes the figure to match, from the blends in `body/`. `tools/make_shapes.py` made those from MakeHuman's CC0 body targets. The build doesn't run it. `js/data/figure-words.js` has every word of encouragement round it, and `js/engine/proof.js` finds what someone's already done
- `js/backup.js`: the backup file, and a restore that can be undone. `js/screens/backup.js` has its sheets
- `js/wipe.js`: "Delete everything". The privacy note is in `js/screens/settings.js`, and `tests/privacy.test.js` holds the code to it
- `js/screens/testers.js`: the hidden menu that turns Plus features on for one phone. Five taps on the version, at the bottom of Settings, open it
- `js/address.js`: spots someone still on an old address, so the app can show them how to bring their log across
- `js/ui.js`: sheets, toasts, taps and icons for every screen. `part()` runs one part of a page, so if it ever breaks the rest still shows
- `js/dates.js`, `js/keys.js`, `js/plus.js`: small helpers
- `sw.js`: offline use. The build fills in the file list and version
- `tests/`: run with Node, no browser needed. `tests/browser/` needs Chrome and Playwright: each file says how to run it at the top of `kit.cjs`. `tests/browser/webkit.cjs` runs the same checks in WebKit, the engine iPhones use, on Ubuntu or Debian with nothing but two packages: `WEBKIT=1 node public/tests/browser/start.cjs`. Run both before a release. Neither is a real phone
