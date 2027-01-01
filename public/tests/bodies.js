// Made-up people for the scanner's tests: 33 points each, where a camera would see them. No camera, no model and no pictures.
import { upright } from "../js/engine/scan.js";

const rad = (d) => (d * Math.PI) / 180;
// The same person, seen by a phone that leans.
export const leaning = (f, roll) => ({ points: upright({ ...f, roll: -roll }).points, roll });
// Someone standing 2.5 m away, 600 px tall. Everything is in pixels, and y goes down.
export function front({ shoulder = 0, hip = 0, roll = 0, knee = 1, squat = 0, jitter = 0, seen = 0.95, turn = 1 } = {}) {
  const p = Array.from({ length: 33 }, () => ({ x: 300, y: 300, seen })), j = () => (Math.random() - 0.5) * jitter, put = (i, x, y) => { p[i] = { x: x + j(), y: y + j(), seen }; }, drop = squat * 170, s = 70 * turn * Math.tan(rad(shoulder)), h = 45 * Math.tan(rad(hip));
  put(0, 300, 130 + drop); put(7, 315, 135 + drop); put(8, 285, 135 + drop); put(11, 300 + 70 * turn, 200 + drop - s); put(12, 300 - 70 * turn, 200 + drop + s); put(23, 345, 380 + drop - h); put(24, 255, 380 + drop + h); put(27, 350, 700); put(28, 250, 700); put(25, 300 + 50 * knee, 540); put(26, 300 - 50 * knee, 540);
  const f = { points: p, roll: 0 }; return roll ? leaning(f, roll) : f;
}
export function side({ head = 0, rounded = 0, way = 1, jitter = 0 } = {}) {
  const p = Array.from({ length: 33 }, () => ({ x: 300, y: 300, seen: 0.3 })), j = () => (Math.random() - 0.5) * jitter, put = (i, x, y, seen = 0.95) => { p[i] = { x: x + j(), y: y + j(), seen }; }, ear = { x: 300, y: 130 }, hip = { x: 300, y: 380 };
  const sh = { x: 300 + way * rounded * 1.8, y: 200 }; if (!rounded) { ear.x = sh.x + way * 70 * Math.tan(rad(head)); } put(23, hip.x, hip.y); put(24, hip.x + 4, hip.y, 0.5); put(11, sh.x, sh.y); put(12, sh.x + 4, sh.y, 0.5); put(7, ear.x, ear.y); put(8, ear.x + 2, ear.y, 0.4); put(0, ear.x + way * 30, ear.y + 5); put(25, 300, 540); put(26, 304, 540, 0.5); put(27, 300, 700); put(28, 304, 700, 0.5); return { points: p, roll: 0 };
}
