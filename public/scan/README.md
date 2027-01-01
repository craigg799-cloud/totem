# The posture scan's engine

These files run on the person's phone. Nothing here talks to Google or to anyone else.

| File | What it is | Where it's from |
|---|---|---|
| `vision_bundle.js` | MediaPipe Tasks Vision, the part the app calls | npm, `@mediapipe/tasks-vision` 0.10.21 (`vision_bundle.mjs`, renamed, not changed) |
| `vision_wasm_internal.js`, `vision_wasm_internal.wasm` | The engine itself | The same package, not changed |
| `pose_landmarker_lite.task` | Google's official body-tracking model | Google, by running `python3 tools/get_scan_model.py` |
| `files.json` | The size and fingerprint each file must have | Ours. The build stops if a file doesn't match |
| `LICENSE.txt`, `THIRD-PARTY.txt` | Apache 2.0, and the licences of the open-source work inside | Google |

**Stay on 0.10.21.** From version 1.0.0 on, the package sends Google a usage report about once a minute while it runs, and its own notes say you must ask people first. That breaks the app's promise that nothing leaves the phone. 0.10.21 sends nothing. A test fails if a file here ever has a reporting address in it.

**After adding the model,** run `node public/tests/browser/scanengine.cjs`. It starts the real engine inside the app and reads live frames with it.

**Trying the bigger "full" model.** Put its name, address, size and fingerprint in `files.json`, then run `python3 tools/get_scan_model.py` again. It's slower and a little more accurate.
