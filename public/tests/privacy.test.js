// The privacy note says what the app does. These checks read the code and hold it to that.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

const root = new URL("../", import.meta.url), files = (dir) => readdirSync(new URL(dir, root), { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${dir}${f.name}/`) : [`${dir}${f.name}`]));
const code = [...files("js/"), "index.html", "sw.js"].map((f) => [f, readFileSync(new URL(f, root), "utf8").replace(/^\s*\/\/.*$/gm, "")]);
const text = (f) => code.find(([n]) => n === f)[1], using = (re) => code.filter(([, text]) => re.test(text)).map(([f]) => f);

test("the camera is touched in one file, without sound, and nothing anywhere can turn what it sees into a picture", () => {
  assert.deepEqual(using(/getUserMedia/), ["js/scan/camera.js"]); const camera = text("js/scan/camera.js"); assert.match(camera, /audio: false/); assert.ok(!/import |fetch|indexedDB|localStorage|caches/.test(camera), "it can't reach anything that saves or sends");
  assert.deepEqual(using(/ImageCapture|capture=|accept="image|toDataURL|toBlob|convertToBlob|MediaRecorder|captureStream|createImageBitmap|new VideoFrame|TrackProcessor|OffscreenCanvas|getImageData|readPixels|drawImage\([^)]*video/i), []);
  // the scan keeps one thing: the record of numbers that engine/scan.js makes
  const live = text("js/screens/scan.js"); assert.deepEqual([...live.matchAll(/\bput\(([^)]*)\)/g)].map((m) => m[1]), ['"scans", rec']); assert.deepEqual([...live.matchAll(/\bwrite\("(\w+)"/g)].map((m) => m[1]), ["scanVoice"]); assert.match(live, /rec = record\(/);
});
test("the scan's record has room for numbers and nothing else", () => {
  const schema = text("js/schemas.js").split('"$id": "totem:scan"')[1].split("add({")[0]; assert.match(schema, /"additionalProperties": false/); const kinds = [...schema.split('"$defs"')[1].matchAll(/"(value|spread|trust)": \{ ([^}]*)\}/g)].map((m) => [m[1], m[2].trim()]); assert.deepEqual(kinds.map(([k]) => k).sort(), ["spread", "trust", "value"]); for (const [k, v] of kinds) assert.match(v, k === "trust" ? /"enum"/ : /"type": "number"/);
});
test("the privacy page says what the app says", () => {
  const page = readFileSync(new URL("privacy.html", root), "utf8"), said = text("js/screens/settings.js").match(/PRIVACY = \[([^]*?)\];/)[1], lines = [...said.matchAll(/"([^"]+)"/g)].map((m) => m[1]); assert.ok(lines.length >= 8);
  for (const l of lines) assert.ok(/camera/.test(l) ? page.includes(l.slice(0, l.indexOf(".") + 1)) : page.includes(l), l); assert.match(page, /default-src 'none'/); assert.ok(!/<script|script-src/.test(page), "no code on it at all");
});
test("nothing is ever sent: no beacons, no sockets, no posts", () => {
  assert.deepEqual(using(/sendBeacon|XMLHttpRequest|WebSocket|EventSource|method:\s*["']POST|RTCPeerConnection/), []);
  const fetches = code.flatMap(([f, text]) => [...text.matchAll(/fetch\(([^)]{0,60})/g)].map((m) => [f, m[1]])).filter(([f]) => f !== "sw.js");
  for (const [f, what] of fetches) assert.ok(!/https?:/.test(what), `${f} fetches ${what}`);
});
test("the page itself forbids outside connections", () => {
  const page = readFileSync(new URL("index.html", root), "utf8"); assert.match(page, /http-equiv="Content-Security-Policy"/); assert.match(page, /connect-src 'self'/); assert.match(page, /default-src 'none'/); assert.match(page, /script-src 'self' 'wasm-unsafe-eval';/, "its own code only. The second word lets the body tracking run, and nothing else");
  const sent = readFileSync(new URL("_headers", root), "utf8"); assert.match(sent, /camera=\(self\), microphone=\(\), geolocation=\(\), payment=\(\), usb=\(\)/);
});
test("no analytics, ads or trackers by name", () => {
  assert.deepEqual(using(/google-analytics|gtag\(|googletagmanager|doubleclick|facebook\.net|hotjar|mixpanel|segment\.io|sentry|plausible|posthog/i), []);
});
