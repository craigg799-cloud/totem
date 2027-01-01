// The privacy note says what the app does. These checks read the code and hold it to that.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

const root = new URL("../", import.meta.url), files = (dir) => readdirSync(new URL(dir, root), { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${dir}${f.name}/`) : [`${dir}${f.name}`]));
const code = [...files("js/"), "index.html", "sw.js"].map((f) => [f, readFileSync(new URL(f, root), "utf8").replace(/^\s*\/\/.*$/gm, "")]);
const using = (re) => code.filter(([, text]) => re.test(text)).map(([f]) => f);

test("no camera, and no pictures taken in from anywhere", () => {
  assert.deepEqual(using(/getUserMedia|ImageCapture|capture=|accept="image|toDataURL|toBlob|drawImage\(.*video/), []);
});
test("nothing is ever sent: no beacons, no sockets, no posts", () => {
  assert.deepEqual(using(/sendBeacon|XMLHttpRequest|WebSocket|EventSource|method:\s*["']POST|RTCPeerConnection/), []);
  const fetches = code.flatMap(([f, text]) => [...text.matchAll(/fetch\(([^)]{0,60})/g)].map((m) => [f, m[1]])).filter(([f]) => f !== "sw.js");
  for (const [f, what] of fetches) assert.ok(!/https?:/.test(what), `${f} fetches ${what}`);
});
test("the page itself forbids outside connections", () => {
  const page = readFileSync(new URL("index.html", root), "utf8"); assert.match(page, /http-equiv="Content-Security-Policy"/); assert.match(page, /connect-src 'self'/); assert.match(page, /default-src 'none'/);
});
test("no analytics, ads or trackers by name", () => {
  assert.deepEqual(using(/google-analytics|gtag\(|googletagmanager|doubleclick|facebook\.net|hotjar|mixpanel|segment\.io|sentry|plausible|posthog/i), []);
});
