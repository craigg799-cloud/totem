// The build on its own copy of the repo: a test version until everyone has signed, a list of what's left, and then a clean launch.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../../", import.meta.url)), SKIP = spawnSync("python3", ["--version"]).status !== 0;

test("the launch build lists what's left, stops, and lets it go once it's all done", { skip: SKIP }, () => {
  const copy = mkdtempSync(join(tmpdir(), "launch-")); try {
    for (const d of ["public", "tools", "js", "fonts", "icons", "body"]) cpSync(join(root, d), join(copy, d), { recursive: true }); rmSync(join(copy, "public/scan/pose_landmarker_lite.task"), { force: true });
    const py = (...a) => { const r = spawnSync("python3", a, { cwd: copy, encoding: "utf8" }); return { ok: r.status === 0, text: r.stdout + r.stderr }; }, built = (f) => readFileSync(join(copy, "dist", f), "utf8"), edit = (f, from, to) => { const t = readFileSync(join(copy, f), "utf8"); assert.ok(t.includes(from), from); writeFileSync(join(copy, f), t.replace(from, to)); };
    const waiting = py("tools/sign_off.py").text.match(/: [1-9]\d* of \d+ waiting/g) || [], plain = py("tools/build_public.py"); assert.ok(plain.ok, plain.text); assert.match(built("js/stage.js"), waiting.length ? /TEST = true/ : /TEST = false/); assert.ok(!/%[A-Z_]+%/.test(built("privacy.html")));
    if (waiting.length) { const r = py("tools/build_public.py", "--launch"); assert.ok(!r.ok); assert.match(r.text, /Not ready to launch:\n {2}- Not read and signed yet: /); }
    for (const page of ["dietitian", "coach", "gp", "labels", "recipes"]) py("tools/sign_off.py", page, "Sam Example, test only"); py("tools/build_public.py"); assert.match(built("js/stage.js"), /TEST = false/, "it stops calling itself a test version");
    const settings = readFileSync(join(copy, "public/js/settings.js"), "utf8"); writeFileSync(join(copy, "public/js/settings.js"), settings.replace(/"contact": "[^"]*"/, '"contact": ""')); writeFileSync(join(copy, "public/_headers"), "/*\n  X-Robots-Tag: noindex\n"); edit("public/js/settings.js", '"recipes": false', '"recipes": true'); edit("public/js/data/skills.js", /checkedOn: "[^"]*"/.exec(readFileSync(join(copy, "public/js/data/skills.js"), "utf8"))[0], 'checkedOn: "2020-01-01"');
    const r = py("tools/build_public.py", "--launch"); assert.ok(!r.ok); assert.ok(!/Not read and signed/.test(r.text)); for (const x of [/over a year ago.*skills\.js/, /No email address/, /X-Robots-Tag/, /get_scan_model\.py/, /locked.*: recipes\./]) assert.match(r.text, x);
    edit("public/js/settings.js", '"contact": ""', '"contact": "hello@example.com"'); edit("public/js/settings.js", '"recipes": true', '"recipes": false'); edit("public/js/settings.js", '"scanner": true', '"scanner": false'); writeFileSync(join(copy, "public/_headers"), "/*\n"); edit("public/js/data/skills.js", "2020-01-01", new Date().toISOString().slice(0, 10));
    const go = py("tools/build_public.py", "--launch"); assert.ok(go.ok, go.text); assert.match(go.text, /Ready to launch\./); assert.match(built("privacy.html"), /mailto:hello@example\.com/); assert.ok(existsSync(join(copy, "dist/js/stage.js")));
  } finally { rmSync(copy, { recursive: true, force: true }); }
});
