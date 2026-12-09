#!/usr/bin/env python3
"""Check every exercise (library entries and EXTRAS cue cards) has valid muscle ids: python3 tools/check_muscles.py"""
import json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
load = lambda f, k: json.loads(open(f'{ROOT}/js/{f}').read().split(f'export const {k} = ', 1)[1].rsplit(';', 1)[0])
ids = {m['id'] for m in load('muscles.js', 'MUSCLES')}
plan = open(f'{ROOT}/js/plan.js').read()
rows = [(e['id'], e.get('muscles')) for e in load('library.js', 'LIBRARY')]
for m in re.finditer(r'\{ id: "([^"]+)",[^\n]*?muscles: \{ main: (\[[^\]]*\]), helpers: (\[[^\]]*\]) \}', plan):
    rows.append((m.group(1), {'main': json.loads(m.group(2)), 'helpers': json.loads(m.group(3))}))
extras = re.findall(r'^  \{ id: "([^"]+)"', plan, re.M)
bad = [f'{i}: no muscles' for i in extras if i not in dict(rows)]
for i, m in rows:
    if not m or not m.get('main'): bad.append(f'{i}: needs at least one main muscle'); continue
    bad += [f'{i}: unknown muscle {x}' for x in m['main'] + m.get('helpers', []) if x not in ids]
print('\n'.join(bad) if bad else f'ok: {len(rows)} exercises, {len(ids)} muscles')
sys.exit(1 if bad else 0)
