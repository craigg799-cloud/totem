#!/usr/bin/env python3
"""Puts Google's official body-tracking model into the public app, for the posture scan. Run it once, then commit the file it adds.

    python3 tools/get_scan_model.py                                      download it from Google
    python3 tools/get_scan_model.py ~/Downloads/pose_landmarker_lite.task    use a copy you've already downloaded

It's Google's own file, under the Apache 2.0 licence, and about 6 MB. Nothing is kept unless it matches the size and fingerprint in public/scan/files.json.
Without it the app builds and works as before, with no posture scan."""
import hashlib, json, sys, urllib.request
from pathlib import Path

FOLDER = Path(__file__).resolve().parent.parent / "public/scan"


def main(copy=None):
    plan = json.loads((FOLDER / "files.json").read_text("utf-8"))
    name, (size, sha) = plan["model"], plan["files"][plan["model"]]
    right = lambda data: len(data) == size and hashlib.sha256(data).hexdigest() == sha
    if copy:
        data = Path(copy).expanduser().read_bytes()
        if not right(data):
            sys.exit(f"{copy} isn't Google's {name}. Its size or fingerprint is different, so nothing was changed.")
    else:
        for address in plan["from"]:
            print("Trying", address)
            try:
                with urllib.request.urlopen(address, timeout=60) as r:
                    data = r.read(size + 1)
            except OSError as e:
                print("  couldn't get it:", e)
                continue
            if right(data):
                break
            print("  that isn't the file we expect, so it's been thrown away")
        else:
            sys.exit(f"No luck. Download {name} in a browser from one of the addresses above, then run this again with the path to it.")
    (FOLDER / name).write_bytes(data)
    print(f"Done: public/scan/{name}. Commit it, and the next build includes the posture scan.")


if __name__ == "__main__":
    main(*sys.argv[1:2])
