#!/usr/bin/env python3
"""Add a new exercise to TOTEM in one command (drawing + data), then rebuild the service worker.

    python3 tools/add_exercise.py --id cable-row --name "Seated cable row" --equipment "Cable machine, V-handle" \\
        --cue "Sit tall, chest proud." --cue "Pull the handle to the belly button." --cue "Pause, then control the return." \\
        --feel "Mid-back and lats." --section compound --area back --main lats,upper_back --helpers biceps,rear_delts,forearms \\
        --group pull --type load --step 2.5 --seed 40 --rest 90 \\
        --start ~/cable-row-start.jpg --end ~/cable-row-end.jpg

Form cues for the drawings: write the key form cues into the image prompt for both frames (joint angles, spine,
feet, where elbows and knees go), from one fixed camera. White lines on black, no highlight and no words: the app lights
the muscles from --main and --helpers. Show both the fully stretched position and the squeeze. Check both frames against those cues before building the loop.

What it does:
  1. copies the two drawings to art/<id>-start.jpg and art/<id>-end.jpg (864x1152, 3:4 portrait)
  2. builds loops/<id>.gif with tools/make_loop.py
  3. appends the entry to js/library.js (name, equipment, section, area, muscles, cues, feel) and js/plan.js META (group, type, step, seed, rest);
     if a cue card with the same id is in EXTRAS it is removed, so the new loop replaces it
  4. runs tools/build_sw.py so phones pick up the new files
  --section is warmup, compound, isolation or stretch; --area is legs, chest, back, shoulders, arms, core or calves.
  The library screen groups by section and filters by section and area; library.js is the one place they live.
  --main and --helpers are comma-separated muscle ids from js/muscles.js (e.g. quads,glutes). Main muscles light bright on the
  body map, helpers light dim. They are stored as "muscles": {"main": [...], "helpers": [...]} on the library entry.
Then: add the id to a session in data/plan.json if you want it in a workout, commit and push.
--type is load (kg), reps (bodyweight reps) or time (seconds). Add --per-hand for dumbbell pairs and --plus for
bodyweight-plus-weight lifts. Use --replace to overwrite an exercise that already exists."""
import argparse, json, os, re, shutil, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import make_loop

SECTIONS = ['warmup', 'compound', 'isolation', 'stretch']
AREAS = ['legs', 'chest', 'back', 'shoulders', 'arms', 'core', 'calves']
p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
p.add_argument('--id', required=True, help='lowercase-with-dashes, e.g. cable-row')
p.add_argument('--name', required=True)
p.add_argument('--equipment', required=True)
p.add_argument('--cue', action='append', required=True, help='repeat for each cue (3 is the norm)')
p.add_argument('--feel', required=True, help='"feel it in..." line')
p.add_argument('--section', required=True, choices=SECTIONS, help='library section: ' + ', '.join(SECTIONS))
p.add_argument('--area', required=True, choices=AREAS, help='body area: ' + ', '.join(AREAS))
p.add_argument('--main', required=True, help='main muscle ids, comma-separated (see js/muscles.js), e.g. quads,glutes')
p.add_argument('--helpers', default='', help='helper muscle ids, comma-separated (optional), e.g. hamstrings,abs')
p.add_argument('--group', required=True, help='push, pull, quads, hinge, arms, shoulders, core, calves, posture, mobility')
p.add_argument('--type', choices=['load', 'reps', 'time'], required=True)
p.add_argument('--seed', type=float, required=True, help='first-session starting kg / reps / seconds')
p.add_argument('--step', type=float, help='kg jump for load exercises (default 2.5)')
p.add_argument('--rest', type=int, default=90, help='rest timer seconds')
p.add_argument('--per-hand', action='store_true')
p.add_argument('--plus', action='store_true')
p.add_argument('--start', required=True, help='start-position drawing (JPG/PNG, 3:4)')
p.add_argument('--end', required=True, help='end-position drawing')
p.add_argument('--replace', action='store_true')
a = p.parse_args()
if not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*', a.id):
    sys.exit('--id must be lowercase letters, digits and dashes')

mus_src = open(f'{ROOT}/js/muscles.js').read()
MUSCLE_IDS = [m['id'] for m in json.loads(mus_src.split('export const MUSCLES = ', 1)[1].rsplit(';', 1)[0])]
ids = lambda v: [x.strip() for x in v.split(',') if x.strip()]
a.main, a.helpers = ids(a.main), ids(a.helpers)
bad = [x for x in a.main + a.helpers if x not in MUSCLE_IDS]
if bad or not a.main:
    sys.exit(f'unknown or missing muscle ids {bad}. Valid ids: ' + ', '.join(MUSCLE_IDS))
num = lambda v: int(v) if float(v).is_integer() else v
lib_path, plan_path = f'{ROOT}/js/library.js', f'{ROOT}/js/plan.js'
src = open(lib_path).read()
head, body = src.split('export const LIBRARY = ', 1)
lib = json.loads(body.rsplit(';', 1)[0])
meta_src = open(plan_path).read()
exists = any(e['id'] == a.id for e in lib) or re.search(rf'^\s*"{re.escape(a.id)}":', meta_src, re.M)
if exists and not a.replace:
    sys.exit(f'{a.id} already exists (use --replace to overwrite)')

os.makedirs(f'{ROOT}/art', exist_ok=True)
for src_img, tag in ((a.start, 'start'), (a.end, 'end')):
    from PIL import Image
    Image.open(os.path.expanduser(src_img)).convert('RGB').resize(make_loop.SIZE, Image.LANCZOS).save(
        f'{ROOT}/art/{a.id}-{tag}.jpg', quality=92)
make_loop.build(f'{ROOT}/art/{a.id}-start.jpg', f'{ROOT}/art/{a.id}-end.jpg', f'{ROOT}/loops/{a.id}.gif')

entry = {'id': a.id, 'name': a.name, 'equipment': a.equipment, 'section': a.section, 'area': a.area, 'muscles': {'main': a.main, 'helpers': a.helpers}, 'gif': f'loops/{a.id}.gif', 'cues': a.cue, 'feel': a.feel}
lib = [e for e in lib if e['id'] != a.id] + [entry]
open(lib_path, 'w').write(head + 'export const LIBRARY = ' + json.dumps(lib, indent=1, ensure_ascii=False) + ';\n')

fields = [f'group: "{a.group}"', f'type: "{a.type}"']
if a.type == 'load': fields.append(f'step: {num(a.step or 2.5)}')
fields.append(f'seed: {num(a.seed)}')
if a.per_hand: fields.append('perHand: true')
if a.plus: fields.append('plus: true')
fields.append(f'rest: {a.rest}')
line = f'  "{a.id}": {{ ' + ', '.join(fields) + ' },\n'
meta_src = re.sub(rf'^\s*"{re.escape(a.id)}":.*\n', '', meta_src, flags=re.M)
# a cue card with this id in EXTRAS is superseded by the new loop (EXTRAS would otherwise override it)
meta_src = re.sub(rf'^  \{{ id: "{re.escape(a.id)}",.*?\}},\n(?=  \{{ id:|\];)', '', meta_src, flags=re.M | re.S)
m = re.search(r'export const META = \{.*?\n\};', meta_src, re.S)
meta_src = meta_src[:m.end() - 2] + line + '};' + meta_src[m.end():]
open(plan_path, 'w').write(meta_src)
subprocess.check_call([sys.executable, f'{ROOT}/tools/build_sw.py'])
print(f'Added {a.id}. Now add it to a session in data/plan.json (optional), then git add -A && git commit && git push.')
