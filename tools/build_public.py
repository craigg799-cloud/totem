#!/usr/bin/env python3
"""Build the public app into dist/, ready for any static host (Cloudflare Pages, Netlify and so on).

    python3 tools/build_public.py             build and check
    python3 tools/build_public.py --serve     build, then serve it at http://localhost:8770
    python3 tools/build_public.py --launch    also list what's left to do before launch, and stop if there's anything

Only files from public/ and the shared files named here are copied. Nothing of the owner's own app goes in, and the checks at the end
stop the build if a file mentions the owner's saved data or repeats a line from the owner's plan."""
import datetime, hashlib, json, re, shutil, sys
from pathlib import Path

from sign_off import marks

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / "public", ROOT / "dist"
SHARED = {"js/figure3d.js": "shared/figure3d.js", "js/muscles.js": "shared/muscles.js",
          "fonts/archivo.woff2": "fonts/archivo.woff2", "fonts/anton.woff2": "fonts/anton.woff2", "fonts/OFL.txt": "fonts/archivo-OFL.txt", "fonts/anton-OFL.txt": "fonts/anton-OFL.txt",
          "icons/icon-192.png": "icons/icon-192.png", "icons/icon-512.png": "icons/icon-512.png", "icons/icon-maskable-512.png": "icons/icon-maskable-512.png",
          **{f"body/{f}": f"body/{f}" for f in ("body.json", "mesh.bin", "surface.webp", "muscles.webp", "hands.bin", "build-woman.bin", "build-bigger.bin", "build-start.bin")}}
SKIP = ("tests/", "README.md", "package.json", "scan/")
OWN_DATA = re.compile(r"""["'`]totem[.-]|plan\.json|["'/](?:me|plan|schedule)\.js["']""")     # the owner's keys, caches and files
LINKS = ("www.w3.org", "beateatingdisorders.org.uk", "doi.org", "creativecommons.org")           # addresses that may appear in the files. The page itself can't connect to anything but its own host


def settings():
    text = (SRC / "js/settings.js").read_text("utf-8")
    try:
        return json.loads(text[text.index("export const SETTINGS =") + 23:].strip().rstrip(";"))
    except ValueError as e:
        sys.exit(f"public/js/settings.js isn't plain JSON after the equals sign: {e}")


def scan_pack():
    """The posture scan's files, if they're all there and each one is exactly what it should be. None while the model is missing, which leaves the scan out."""
    plan, there = json.loads((SRC / "scan/files.json").read_text("utf-8")), []
    for name, (size, sha) in plan["files"].items():
        f = SRC / "scan" / name
        if not f.exists():
            if name == plan["model"]:
                return None
            sys.exit(f"public/scan/{name} is missing. Get it from git again.")
        data = f.read_bytes()
        if len(data) != size or hashlib.sha256(data).hexdigest() != sha:
            sys.exit(f"public/scan/{name} isn't the file it should be. Its size or fingerprint doesn't match public/scan/files.json.")
        there.append([name, size, sha])
    return {"v": hashlib.sha1("".join(x[2] for x in there).encode()).hexdigest()[:10], "engine": plan["engine"], "model": plan["model"], "files": there}


def build():
    s = settings()
    name, address = s["name"], s["address"].strip()
    if address and not re.fullmatch(r"https://[a-z0-9.-]+/?", address):
        sys.exit('address in public/js/settings.js should look like "https://totem-app.pages.dev", with nothing after the name.')
    address = address and address.rstrip("/") + "/"
    prefix, pack = re.search(r'CACHE_PREFIX = "(.+?)"', (SRC / "js/keys.js").read_text("utf-8")).group(1), scan_pack()
    fill = {"%NAME%": name, "%CANONICAL%": f'<link rel="canonical" href="{address}">\n<meta property="og:url" content="{address}">' if address else "",
            "%CACHE_PREFIX%": prefix, "%SCAN%": f"{prefix}scan-{pack['v']}" if pack else "", "%CONTACT%": f'<p>Questions about any of this: <a href="mailto:{s["contact"]}">{s["contact"]}</a>.</p>' if s["contact"] else ""}
    shutil.rmtree(OUT, ignore_errors=True)
    for f in sorted(p for p in SRC.rglob("*") if p.is_file()):
        rel = f.relative_to(SRC).as_posix()
        if rel.startswith(SKIP):
            continue
        to = OUT / rel
        to.parent.mkdir(parents=True, exist_ok=True)
        if f.suffix in (".html", ".webmanifest") or rel == "sw.js":
            text = f.read_text("utf-8")
            for k, v in fill.items():
                text = text.replace(k, v)
            to.write_text(text, "utf-8")
        else:
            shutil.copyfile(f, to)
    if pack:
        shutil.copytree(SRC / "scan", OUT / "scan", ignore=shutil.ignore_patterns("README.md", "files.json"))
        src = (OUT / "js/scan/pack.js").read_text("utf-8")
        (OUT / "js/scan/pack.js").write_text(src.replace("PACK = null", "PACK = " + json.dumps(pack)), "utf-8")
    if not unread():                                   # everyone has signed, so it stops calling itself a test version
        src = (OUT / "js/stage.js").read_text("utf-8")
        (OUT / "js/stage.js").write_text(src.replace("TEST = true", "TEST = false"), "utf-8")
    for a, b in SHARED.items():
        (OUT / b).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(ROOT / a, OUT / b)
    files = sorted(p.relative_to(OUT).as_posix() for p in OUT.rglob("*") if p.is_file() and p.name not in ("sw.js", "_headers") and not p.name.endswith("OFL.txt") and p.relative_to(OUT).parts[0] != "scan")
    digest = hashlib.sha1()
    for f in files:
        digest.update(f.encode() + (OUT / f).read_bytes())
    sw = (OUT / "sw.js").read_text("utf-8").replace("%VERSION%", digest.hexdigest()[:10]).replace("/*FILES*/", ", ".join(json.dumps(f) for f in ["./"] + files))
    (OUT / "sw.js").write_text(sw, "utf-8")
    return files, pack


def own_lines():
    """Every sentence in the owner's plan (meals, packing, sessions, tips). The sayings are general, so they're left out."""
    plan, out = ROOT / "data/plan.json", set()
    def walk(v):
        if isinstance(v, str) and len(v) >= 24: out.add(v)
        elif isinstance(v, dict): [walk(x) for k, x in v.items() if k != "quotes"]
        elif isinstance(v, list): [walk(x) for x in v]
    if plan.exists():
        walk(json.loads(plan.read_text("utf-8")))
    return out


def check(files):
    bad, own = [], own_lines()
    for f in files + ["sw.js"]:
        if not f.endswith((".js", ".css", ".html", ".webmanifest", ".json")):
            continue
        text = (OUT / f).read_text("utf-8")
        for m in sorted(set(OWN_DATA.findall(text))):
            bad.append(f"{f}: mentions the owner's saved data or files ({m})")
        for line in own:
            if line in text:
                bad.append(f'{f}: repeats a line from the owner\'s plan: "{line[:50]}"')
        for m in re.findall(r"%[A-Z_]{4,}%", text):
            bad.append(f"{f}: {m} wasn't filled in")
        if f.endswith(".js"):
            for m in re.findall(r"""(?:from|import)\s*\(?\s*["'](\.[^"']+)["']""", text):
                if not (OUT / f).parent.joinpath(m).resolve().is_file():
                    bad.append(f"{f}: imports {m}, which isn't in the build")
        if f.startswith("js/data/recipes/"):           # the app adds recipes up from their ingredients, so a typed number could only ever be wrong
            for m in re.findall(r"(?i)(\d+ ?(?:kcal|calories)\b|(?<![-\w])(?:kcal|calories|protein|carbs)\b ?[:=]? ?\d+|\d+ ?g (?:of )?(?:protein|carbs|fat)\b)", text):
                bad.append(f'{f}: has a typed nutrition number, "{m}"')
        for host in re.findall(r"https?://([\w.-]+)", re.sub(r"(?m)^\s*//.*$", "", text)):
            if host not in LINKS and host not in settings()["address"]:
                bad.append(f"{f}: has an outside address, {host}")
    return bad


def unread():
    """Who still has health content to read, and how many files: {"coach": 14, ...}."""
    left = {}
    for _, page, name in marks():
        if not name:
            left[page] = left.get(page, 0) + 1
    return left


def before_launch(pack):
    """Everything that's left to do before the public can have it, each with how to do it."""
    s, todo = settings(), []
    if left := unread():
        todo.append("Not read and signed yet: " + ", ".join(left) + '. Make the pages for them with: node tools/review_pages.mjs <folder>. Then, for each one: python3 tools/sign_off.py coach "Their Name"')
    year = (datetime.date.today() - datetime.timedelta(days=365)).isoformat()
    if old := sorted({f.relative_to(ROOT).as_posix() for f in (SRC / "js").rglob("*.js") if any(d < year for d in re.findall(r'checkedOn: "([\d-]+)"', f.read_text("utf-8")))}):
        todo.append("Checked over a year ago, so read again: " + ", ".join(old))
    if not s["contact"]:
        todo.append("No email address for feedback. Put one in contact, in public/js/settings.js. The privacy page shows it too.")
    if not s["address"]:
        todo.append("No address. Put it in public/js/settings.js.")
    if "noindex" in (SRC / "_headers").read_text("utf-8"):
        todo.append("Search engines are still told to stay away. Take the X-Robots-Tag line out of public/_headers.")
    if s["beta"]["scanner"] and not pack:
        todo.append("The posture scan is missing Google's model. Run python3 tools/get_scan_model.py, or set scanner to false in public/js/settings.js to launch without it.")
    if locked := [k for k, on in s["plus"].items() if on]:
        todo.append("These Plus features are locked, and there's no way to buy them yet: " + ", ".join(locked) + ". Set them to false in public/js/settings.js.")
    return todo


if __name__ == "__main__":
    files, pack = build()
    problems = check(files)
    if problems:
        sys.exit("Stopped. Fix these first:\n  " + "\n  ".join(problems))
    size = sum((OUT / f).stat().st_size for f in files)
    print(f"dist/ is ready: {len(files)} files, {size / 1024:.0f} KB")
    if pack:
        print(f"  posture scan: in this build. Its {sum(x[1] for x in pack['files']) / 1e6:.0f} MB downloads only when someone opens it")
    else:
        print("  posture scan: left out, because Google's model isn't in public/scan/ yet. Add it with: python3 tools/get_scan_model.py")
    if left := unread():
        print("  test version: still to be read and signed: " + ", ".join(f"{page} ({n})" for page, n in left.items()))
    if "--launch" in sys.argv:
        if todo := before_launch(pack):
            sys.exit("Not ready to launch:\n  - " + "\n  - ".join(todo))
        print("Ready to launch.")
    if "--serve" in sys.argv:
        import functools, http.server
        print("http://localhost:8770  (Ctrl+C to stop)")
        http.server.ThreadingHTTPServer(("", 8770), functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(OUT))).serve_forever()
