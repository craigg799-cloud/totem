#!/usr/bin/env python3
"""Put someone's name on what they've checked, or see what's still waiting.

    python3 tools/sign_off.py                                          what's waiting, and for whom
    python3 tools/sign_off.py coach "Sam Example, HCPC PH00000"          their name on everything that was on the coach's pages
    python3 tools/sign_off.py coach "Sam Example, HCPC PH00000" skills   only in files with "skills" in the name

Make their changes first, because the name says the words in the files are the ones they agreed to. The pages for them to read come from
node tools/review_pages.mjs <folder>. Today's date goes in beside the name. Anyone can read the app's files, so check they're happy to be named there."""
import datetime, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGES = {"dietitian": ["dietitian", "dietitian or pharmacist"], "coach": ["physio or coach"], "gp": ["GP, nurse or pharmacist"],
         "labels": ["someone with the labels in front of them, and a dietitian"], "recipes": ["someone who has cooked every one"]}
MARK = re.compile(r'(?P<before>checkedOn: "[^"]*", )?reviewer: "(?P<who>[^"]+)", checkedBy: "(?P<name>[^"]*)"(?P<after>, checkedOn: "[^"]*")?')
FILES = sorted((ROOT / "public/js").rglob("*.js")) + [ROOT / "tools/make_foods.py"]      # a tool writes the food tables, so the name goes in there too


def marks():
    """Every place a name goes: (file, which page it was on, the name there now)."""
    page = {who: p for p, l in PAGES.items() for who in l}
    return [(f.relative_to(ROOT).as_posix(), page[m["who"]], m["name"]) for f in FILES for m in MARK.finditer(f.read_text("utf-8"))]


def sign(page, name, words=()):
    """Put the name and today's date in. Gives back the files that changed."""
    day, changed = datetime.date.today().isoformat(), []
    def signed(m):
        if m["who"] not in PAGES[page]:
            return m[0]
        who = f'reviewer: "{m["who"]}", checkedBy: "{name}"'
        return f'checkedOn: "{day}", {who}' if m["before"] else f'{who}, checkedOn: "{day}"'
    for f in FILES:
        old = f.read_text("utf-8")
        new = MARK.sub(signed, old) if not words or any(w in f.name for w in words) else old
        if new != old:
            f.write_text(new, "utf-8")
            changed.append(f.relative_to(ROOT).as_posix())
    return changed


if __name__ == "__main__":
    args = sys.argv[1:]
    if not args:
        for p in PAGES:
            mine = [(f, n) for f, page, n in marks() if page == p]
            print(f'{p}: {sum(not n for _, n in mine)} of {len(mine)} waiting' + "".join(f"\n    {f}: {n or 'waiting'}" for f, n in mine))
        sys.exit()
    if len(args) < 2 or args[0] not in PAGES:
        sys.exit("Say which pages they read, then their name. The pages are: " + ", ".join(PAGES))
    name = " ".join(args[1].split())
    if len(name.split()) < 2 or re.search(r'["\\<>{}$`]', name):
        sys.exit("That doesn't look like a full name.")
    print("\n".join(sign(args[0], name, args[2:])) or "Nothing changed. No file on those pages has that word in its name.")
