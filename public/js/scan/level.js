// How far the phone leans, from its own tilt sensor. A phone leaning two degrees would add two degrees to every reading, so each frame carries the lean it was seen with.
const deg = (r) => (r * 180) / Math.PI;
// x is towards the phone's right edge, y towards its top and z out of the screen. Android and iPhones point the three of them opposite ways, so y says which this is: a phone that's standing up has it the longest.
// lean: degrees clockwise, as you look at the screen. tip: degrees away from upright, back or forward. flat: lying down or on its side.
export function leanOf({ x, y, z }) { const way = y < 0 ? -1 : 1, across = Math.hypot(x, y); return { lean: deg(Math.atan2(-x * way, y * way)), tip: deg(Math.atan2(Math.abs(z), across)), flat: Math.abs(x) > Math.abs(y) || Math.abs(z) > across }; }

let now = null, listening = false;
function heard(e) { const a = e.accelerationIncludingGravity; if (a?.x == null || a.y == null || a.z == null) return; const k = now ? 0.15 : 1; now = { x: (now?.x || 0) * (1 - k) + a.x * k, y: (now?.y || 0) * (1 - k) + a.y * k, z: (now?.z || 0) * (1 - k) + a.z * k }; }      // smoothed over about a third of a second
// Starts listening. iPhones ask the person first, and only straight after a tap. Gives false if the sensor's missing or they said no.
export async function watchLean() {
  try { if (globalThis.DeviceMotionEvent?.requestPermission && (await DeviceMotionEvent.requestPermission()) !== "granted") return false; } catch (e) { return false; }
  now = null; if (!listening) { addEventListener("devicemotion", heard); listening = true; } for (let i = 0; i < 15 && !now; i++) await new Promise((ok) => setTimeout(ok, 100)); return !!now;
}
export const phone = () => now && leanOf(now);
export function stopLean() { removeEventListener("devicemotion", heard); listening = false; now = null; }
