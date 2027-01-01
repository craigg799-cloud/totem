#!/usr/bin/env python3
"""Writes public/js/data/foods.js, the public app's food list, from tools/foods.txt and two official food tables.

    python3 tools/make_foods.py                fetch the tables, check them and write the file
    python3 tools/make_foods.py --tables DIR   use .tgz files you already have in DIR

foods.txt holds everything a person types: names, allergens, packs and portions. Nobody types a nutrition number. Each row names an
entry in one of these tables, and the numbers per 100 g are copied from it:

    BLS 4.0         Max Rubner-Institut (2025): Bundeslebensmittelschlüssel, Version 4.0. CC BY 4.0. DOI 10.25826/Data20251217-134202-0
                    Carbohydrate is what the body can use, without the fibre, the way a UK label counts it.
    USDA SR Legacy  U.S. Department of Agriculture, FoodData Central (2019). Public domain. Used where BLS has no such food.
                    It counts fibre as carbohydrate, so the fibre comes off here.

The tables come as plain data inside two npm packages. They're read as text and never run. Calories are worked out the way UK labels do it."""
import base64, csv, hashlib, io, json, re, sys, tarfile, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LIST, OUT = ROOT / "tools/foods.txt", ROOT / "public/js/data/foods.js"
PACKAGES = {
    "foods-0.0.3.tgz": ("https://registry.npmjs.org/@thereforejs/foods/-/foods-0.0.3.tgz", "AhAvdcDsbIOWlDD+qrUjNCDcTMLDu4DTM2JlU6eaUqRXBul6YdOrv9sKM/yjir23yRTMb/mY7TQFlU4W3cTsCQ=="),
    "tempo-food-db-1.0.0.tgz": ("https://registry.npmjs.org/tempo-food-db/-/tempo-food-db-1.0.0.tgz", "wALzOQ7yFjiuvXvKLase8nf1rXj39Ws1QfcL2kemdpZOBlWI0yqfYRHp/h/odaCH1VEB7E1eSdPXfZ9+mg92/w=="),
}
ALLERGENS = {"ce", "gl", "cr", "eg", "fi", "lu", "mi", "mo", "mu", "pe", "se", "so", "su", "nu", "?"}
KINDS = set("cblgkfsxdrehzap")


def package(name, folder):
    url, want = PACKAGES[name]
    data = next((p.read_bytes() for p in Path(folder).glob("*.tgz") if base64.b64encode(hashlib.sha512(p.read_bytes()).digest()).decode() == want), None) if folder else urllib.request.urlopen(url, timeout=60).read()
    if data is None or base64.b64encode(hashlib.sha512(data).digest()).decode() != want:
        sys.exit(f"{name} isn't the file this was written for.")
    return tarfile.open(fileobj=io.BytesIO(data))


def tables(folder):
    """Every entry as {code: (protein, carbs, fat, fibre, salt, kcal)}, per 100 g."""
    n, out = (lambda v: float(v or 0)), {}
    text = package("foods-0.0.3.tgz", folder).extractfile("package/dist/index.mjs").read().decode()
    for code, body in re.findall(r"^const ([A-Z_0-9]+) = (\{.*?^\});", text, re.S | re.M):
        p = {k: n(v) for k, v in json.loads(body)["per100g"].items()}
        out[code] = (p["protein"], p["carbohydrate"], p["fat"], p["fibre"], p["sodium"] * 2.5, 4 * p["protein"] + 4 * (p["carbohydrate"] - p["polyols"]) + 9 * p["fat"] + 2 * p["fibre"] + 7 * p["alcohol"] + 2.4 * p["polyols"] + 3 * p["organicAcids"])
    for r in csv.DictReader(io.StringIO(package("tempo-food-db-1.0.0.tgz", folder).extractfile("package/data/tempolife-foods.csv").read().decode())):
        if r["source"] == "usda_sr_legacy":
            protein, fibre, fat = n(r["protein"]), n(r["fiber"]), n(r["fat"]); carbs = max(0, n(r["carbs"]) - fibre)
            out["us:" + r["id"]] = (protein, carbs, fat, fibre, n(r["salt"]), 4 * protein + 4 * carbs + 9 * fat + 2 * fibre)
    return out


def rows(text, known):
    section, seen, problems, out = None, set(), [], []
    for i, line in enumerate(text.splitlines(), 1):
        if not line.strip() or line.startswith(("#", "!")):
            continue
        if line.startswith("["):
            section = line; out.append(line); continue
        f = line.split("|")
        wrong = [] if len(f) == 10 else [f"{len(f)} fields instead of 10"]
        if not wrong:
            id_, name, code, kind, contains, may, cost, unit, packs, words = f
            if id_ in seen: wrong.append("the id is used twice")
            seen.add(id_)
            entry = code.removesuffix("-salt")
            if entry not in known: wrong.append(f"no entry {code} in the tables")
            if not kind or set(kind) - KINDS: wrong.append(f"kind {kind!r}")
            if set(filter(None, (contains + "," + may).split(","))) - ALLERGENS: wrong.append("an allergen code nobody knows")
            if cost not in "123" or not cost: wrong.append("cost should be 1, 2 or 3")
            if unit and not re.fullmatch(r"(tsp|tbsp|ml) [\d.]+|[\d.]+ [^/|]+/[^/|]+", unit): wrong.append(f"unit {unit!r}")
            if not all(re.fullmatch(r"\d+(@\d+(\.\d\d)?)?(=[^,|]+)?", p) for p in packs.split(",") if p): wrong.append(f"packs {packs!r}")
        if wrong:
            problems.append(f"  line {i}, {f[0]}: " + "; ".join(wrong)); continue
        protein, carbs, fat, fibre, salt, kcal = known[entry]
        if code != entry: salt = 0
        out.append("|".join([id_, name, kind, contains, may, cost, unit, packs, words, f"{kcal:.0f}", *(f"{v:.1f}".removesuffix(".0") for v in (protein, carbs, fat, fibre)), f"{salt:.2f}".rstrip("0").rstrip("."), code]))
    if problems:
        sys.exit("Fix these in tools/foods.txt:\n" + "\n".join(problems))
    return out


if __name__ == "__main__":
    folder = sys.argv[sys.argv.index("--tables") + 1] if "--tables" in sys.argv else None
    text = LIST.read_text("utf-8")
    lines, priced = rows(text, tables(folder)), re.search(r"^! prices checked (\d{4}-\d{2})$", text, re.M)
    OUT.write_text('''// Made by tools/make_foods.py from tools/foods.txt. Don't edit it by hand: change foods.txt and run that again.
// Numbers are per 100 g, as bought. They come from the German food tables, BLS 4.0 (Max Rubner-Institut, 2025, CC BY 4.0, DOI 10.25826/Data20251217-134202-0),
// and where the code starts with us: from the American ones (USDA FoodData Central, SR Legacy). Allergens were typed in from general knowledge of UK products.
// Nobody has checked them against labels yet: the public launch waits for that.
export const SOURCE = { kind: "content", ref: "BLS 4.0 and USDA SR Legacy", checkedOn: "2027-01-01", reviewer: "someone with the labels in front of them, and a dietitian", checkedBy: "" };
// The month somebody last checked shelf prices. Empty means never, so the shopping list shows no total.
export const PRICED = "''' + (priced.group(1) if priced else "") + '''";
// id | name | kind | contains | may contain | cost | one of them | packs | other words | kcal | protein | carbs | fat | fibre | salt | code. The key is in tools/foods.txt.
export const TABLE = `
''' + "\n".join(lines) + "\n`;\n", "utf-8")
    print(f"{OUT.relative_to(ROOT)}: {sum(not l.startswith('[') for l in lines)} foods")
