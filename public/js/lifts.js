// Animations for exercises that are only in the public app. They're added to the shared figure when it loads, so the shared file stays as it is.
// Same format as LIFTS in the shared file: two positions of the body, a tempo, a camera and the kit. Units: 1 = 10 cm, y is up, z is forwards.
import { toolbox } from "./lifts/tools.js";
import barbell from "./lifts/barbell.js";
import machines from "./lifts/machines.js";
import arms from "./lifts/arms.js";
import skills from "./lifts/skills.js";
import mobility from "./lifts/mobility.js";
import home from "./lifts/home.js";

// One file for each kind of move, in the order they were added. A later one can use what an earlier one made.
const PACKS = [barbell, machines, arms, skills, mobility, home];

export function addLifts({ LIFTS, Kit }) {
  const GY = -8.18, IRON = [.028, .03, .033, .3], STEEL = [.30, .32, .34, .7], WOOD = [.11, .065, .035, .3], PAD = [.05, .052, .058, .3], BAND = [.05, .15, .40, .3];
  const turnX = (d) => { const a = d * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; };
  const grip = (B, sk, s) => { const i = B.bn["hand" + s], R = sk.R[i], g = B.grip[s], h = B.bones[i].h, d = [g[0] - h[0], g[1] - h[1], g[2] - h[2]], H = sk.H[i]; return [0, 1, 2].map((k) => H[k] + R[k * 3] * d[0] + R[k * 3 + 1] * d[1] + R[k * 3 + 2] * d[2]); };
  const bells = LIFTS["overhead-press"].kit, bar = LIFTS["barbell-row"].kit;
  const bench = (o, z0, z1, top = 4.3, w = 1.35) => { Kit.box(o, [0, GY + top - .28, (z0 + z1) / 2], [w, .28, (z1 - z0) / 2], PAD); for (const z of [z0 + .7, z1 - .7]) { Kit.rod(o, [0, GY + top - .5, z], [0, GY + .15, z], .16, STEEL, 8); Kit.rod(o, [-w * .95, GY + .15, z], [w * .95, GY + .15, z], .15, STEEL, 8); } };
  const mat = (o, z0, z1) => Kit.box(o, [0, GY + .03, (z0 + z1) / 2], [3.2, .05, (z1 - z0) / 2], PAD);
  const copy = (id, more) => ({ ...LIFTS[id], ...more }), keys = (id) => LIFTS[id].keys;
  const SUPINE = { hips: [0, -4.72, 1.0], pelvis: [-90, 0, 0], spine: [-3, 0, 0], head: [4, 0, 0], leg: { at: [2.3, -7.4577, 4.4], knee: [.35, 1, .5], foot: [0, 14, 0] } };   // on a flat bench
  const FLOOR = { hips: [0, -9.02, .1], pelvis: [-90, 0, 0], spine: [-3, 0, 0], head: [6, 0, 0], leg: { at: [1.35, -7.4577, 5.0], knee: [.1, 1, .5], foot: [0, 6, 0] } };          // on the floor, knees bent
  const back = (z, heel) => { const a = heel * Math.PI / 180; return { at: [-.9, GY + .28 + .4423 * Math.cos(a) + 1.39 * Math.sin(a), z + 1.39 + .4423 * Math.sin(a) - 1.39 * Math.cos(a)], knee: [-.1, -.35, 1], foot: [heel, 4, 0], toe: heel }; };   // the back foot of a split stance, toes down and heel up

  const extra = {
    "db-rdl": copy("romanian-deadlift", { kit: bells }),
    "db-row": copy("barbell-row", { kit: bells }),
    "split-squat": { cam: { turn: -58, dist: 52, at: [0, -.2, 0] }, tempo: [2.3, .4, 1.3, .5], keys: [
      { hips: [0, -.62, -.2], pelvis: [2, 0, 0], head: [0, 0, 0], arm: { dir: [.30, -1, -.02], fore: [.04, -1, .22] }, legL: { at: [.95, -7.4577, 2.5], knee: [.12, 0, 1], foot: [0, 5, 0] }, legR: back(-3.3, 38) },
      { hips: [0, -4.35, -.75], pelvis: [4, 0, 0], spine: [-2, 0, 0], head: [-2, 0, 0], arm: { dir: [.30, -1, -.02], fore: [.04, -1, .22] }, legL: { at: [.95, -7.4577, 2.5], knee: [.12, 0, 1], foot: [0, 5, 0] }, legR: { ...back(-3.3, 56), knee: [-.05, -1, .5] } }], kit() {} },
    "box-squat": { cam: { turn: -52, dist: 53, at: [0, .2, -.6] }, tempo: [2.2, .8, 1.3, .5], keys: [
      { ...keys("goblet-squat")[0], arm: { dir: [.34, -.35, 1], fore: [-.34, .1, 1] }, leg: { at: [1.5, -7.4577, .4], knee: [.35, 0, 1], foot: [0, 16, 0] }, hips: [0, .02, -.1] },
      { hips: [0, -3.95, -2.75], pelvis: [34, 0, 0], spine: [3, 0, 0], head: [-24, 0, 0], arm: { dir: [.34, -.1, 1], fore: [-.34, .2, 1] }, leg: { at: [1.5, -7.4577, .4], knee: [.5, 0, 1], foot: [0, 16, 0] } }],
      kit(o) { Kit.box(o, [0, GY + 1.95, -3.9], [2.0, 1.95, 1.5], WOOD); } },
    "dead-hang": copy("pull-up", { tempo: [1.6, 1.4, 1.6, 1.4], keys: [keys("pull-up")[0], { ...keys("pull-up")[0], hips: [0, -.3, .35], arm: { ...keys("pull-up")[0].arm, sho: .34, clav: .1, shrug: -4 } }] }),
    "db-bench": { cam: { turn: -48, tilt: 8, dist: 54, at: [0, -1.4, -.6] }, tempo: [2.4, .4, 1.3, .4], keys: [
      { ...SUPINE, arm: { at: [1.7, 4.3, -3.2], soft: 1, bar: [1, 0, 0], elbow: [1, -.2, .5], sho: .2, clav: .08 } },
      { ...SUPINE, spine: [-6, 0, 0], arm: { at: [4.1, -.7, -2.4], bar: [1, .1, .3], elbow: [.7, -1, .35], sho: .16, clav: .05, reach: 8 } }],
      kit(o, sk, B) { bells(o, sk, B); bench(o, -6.6, 1.6); } },
    "db-floor-press": { cam: { turn: -56, tilt: 10, dist: 48, at: [0, -5.0, -.6] }, tempo: [2.2, .8, 1.2, .4], keys: [
      { ...FLOOR, arm: { at: [1.7, .2, -4.2], soft: 1, bar: [1, 0, 0], elbow: [1, -.2, .5], sho: .2, clav: .08 } },
      { ...FLOOR, arm: { at: [3.9, -5.0, -3.3], bar: [1, .1, .3], elbow: [1, -.7, .5], sho: .14, clav: .04 } }],
      kit(o, sk, B) { bells(o, sk, B); mat(o, -8.4, 7.2); } },
    "barbell-press": { cam: { turn: -28, dist: 68, at: [0, 2.8, 0] }, tempo: [1.3, .4, 2.4, .4], up: true, keys: [
      { ...keys("overhead-press")[0], spine: [-4, 0, 0], arm: { at: [2.45, 6.15, 1.75], bar: [1, 0, 0], elbow: [.35, -1, .75], sho: .3, clav: .12 } },
      { ...keys("overhead-press")[1], arm: { at: [2.45, 14.6, .1], bar: [1, 0, 0], elbow: [1, -.1, .2], sho: .42, clav: .2, shrug: 7 } }], kit: bar },
    "hip-thrust": { cam: { turn: 62, tilt: 8, dist: 52, at: [0, -3.6, 0] }, tempo: [1.1, 1, 2, .4], up: true, keys: [
      { hips: [0, -6.5, .35], pelvis: [-62, 0, 0], spine: [4, 0, 0], head: [22, 0, 0], arm: { at: [2.5, -3.75, 1.75], bar: [1, 0, 0], elbow: [1, -.1, -.4], sho: .12, clav: .05 }, leg: { at: [1.55, -7.4577, 4.9], knee: [.25, 1, .5], foot: [0, 12, 0] } },
      { hips: [0, -4.35, .85], pelvis: [-91, 0, 0], spine: [5, 0, 0], head: [34, 0, 0], arm: { at: [2.5, -1.7, 1.55], bar: [1, 0, 0], elbow: [1, -.1, -.4], sho: .12, clav: .05 }, leg: { at: [1.55, -7.4577, 4.9], knee: [.25, 1, .5], foot: [0, 12, 0] } }],
      kit(o, sk, B) { bar(o, sk, B); Kit.box(o, [0, GY + 3.3, -5.1], [4.2, .3, 1.15], PAD); for (const x of [-3.2, 3.2]) { Kit.rod(o, [x, GY + 3, -5.1], [x, GY + .15, -5.1], .17, STEEL, 8); Kit.rod(o, [x, GY + .15, -6.2], [x, GY + .15, -4], .15, STEEL, 8); } } },
    "inverted-row": { cam: { turn: 46, tilt: 6, dist: 66, at: [0, -3.2, 5.6] }, tempo: [1.2, .6, 2.2, .4], up: true, keys: [
      { hold: 1, hips: [0, -6.5, 5.0], pelvis: [-75, 0, 0], spine: [-2, 0, 0], head: [4, 0, 0], arm: { at: [2.5, 1.2, 1.3], bar: [1, 0, 0], elbow: [1, -.3, .4], sho: .34, clav: .16 }, leg: { at: [.7, -7.3, 13.2], knee: [.05, 1, .25], foot: [-42, 4, 0] } },
      { hips: [0, -3.55, 6.1], pelvis: [-58, 0, 0], spine: [-5, 0, 0], head: [2, 0, 0], arm: { at: [2.5, 1.2, 1.3], bar: [1, 0, 0], elbow: [1, -1, .5], sho: .2, clav: .06 }, leg: { at: [.7, -7.3, 13.2], knee: [.05, 1, .25], foot: [-42, 4, 0] } }],
      kit(o) { Kit.rod(o, [-4.6, 1.2, 1.3], [4.6, 1.2, 1.3], .19, STEEL, 12); for (const x of [-4.6, 4.6]) { Kit.rod(o, [x, 1.6, 1.3], [x, GY, 1.3], .2, IRON, 10); Kit.rod(o, [x, GY + .15, -.6], [x, GY + .15, 3.2], .17, IRON, 8); } } },
    "chest-supported-row": copy("prone-y-raise", { cam: { turn: 128, dist: 50, at: [0, -1.5, 1.2] }, tempo: [1.1, .8, 2.2, .4], keys: [
      { ...keys("prone-y-raise")[0], arm: { dir: [.12, -.66, .75], fore: [.06, -.66, .75], bar: [1, 0, 0], sho: .3, clav: .15 } },
      { ...keys("prone-y-raise")[1], arm: { dir: [.72, -.30, -.78], fore: [.02, -.66, .75], bar: [.8, 0, -.4], sho: .2, clav: .06 } }] }),
    "band-row": { cam: { turn: 58, dist: 60, at: [0, .4, 2.6] }, tempo: [1.1, .9, 2, .4], up: true, keys: [
      { ...keys("face-pull")[0], arm: { at: [1.25, 4.3, 5.6], bar: [.1, -1, .1], elbow: [.7, -.6, -.4], sho: .34, clav: .2 } },
      { ...keys("face-pull")[1], arm: { at: [2.0, 2.9, 1.1], bar: [.1, -1, .1], elbow: [.35, -.3, -1], sho: .2, clav: .06 } }],
      kit(o, sk, B) { for (const s of ["L", "R"]) { const g = grip(B, sk, s); Kit.rod(o, g, [g[0] * .12, 4.1, 10.4], .11, BAND, 7); } Kit.rod(o, [0, GY, 10.6], [0, 8.4, 10.6], .32, IRON, 10); Kit.rod(o, [0, 3.9, 10.6], [0, 4.3, 10.6], .36, BAND, 10); } },
    "cable-row": { cam: { turn: 62, dist: 58, at: [0, -2.6, 2.6] }, tempo: [1.1, .8, 2.3, .4], up: true, keys: [
      { hips: [0, -5.0, -1.9], pelvis: [14, 0, 0], spine: [8, 0, 0], head: [-10, 0, 0], arm: { at: [.5, .1, 4.3], bar: [.1, -1, .05], elbow: [.7, -.6, -.4], sho: .34, clav: .2 }, leg: { at: [1.1, -4.1, 6.0], knee: [.2, 1, .2], foot: [-58, 6, 0] } },
      { hips: [0, -5.0, -1.9], pelvis: [-2, 0, 0], spine: [-5, 0, 0], head: [0, 0, 0], arm: { at: [.55, -.9, -.1], bar: [.1, -1, .05], elbow: [.5, -.25, -1], sho: .18, clav: .05 }, leg: { at: [1.1, -4.1, 6.0], knee: [.2, 1, .2], foot: [-58, 6, 0] } }],
      kit(o, sk, B) { const a = grip(B, sk, "L"), b = grip(B, sk, "R"), m = [0, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 + .8]; Kit.rod(o, a, [0, m[1], m[2]], .11, STEEL, 8); Kit.rod(o, b, [0, m[1], m[2]], .11, STEEL, 8); Kit.rod(o, [0, m[1], m[2]], [0, -1.6, 10.6], .05, IRON, 6); Kit.box(o, [0, GY + 3.0, -1.9], [1.5, .28, 2.0], PAD); Kit.rod(o, [0, GY + 2.8, -3], [0, GY + .15, -3], .17, STEEL, 8); Kit.rod(o, [0, GY + .15, -3.6], [0, GY + .15, 10.9], .2, IRON, 8); Kit.rod(o, [0, GY + 2.8, -.4], [0, GY + .15, -.4], .17, STEEL, 8);
        Kit.box(o, [0, GY + 3.1, 7.35], [2.1, 1.1, .1], IRON, turnX(-24)); for (let i = 0; i < 7; i++) Kit.box(o, [0, GY + .5 + i * .42, 10.9], [1.1, .18, .5], STEEL); for (const x of [-1.3, 1.3]) Kit.rod(o, [x, GY, 10.9], [x, .6, 10.9], .14, IRON, 8); Kit.rod(o, [-1.3, .6, 10.9], [1.3, .6, 10.9], .14, IRON, 8); } },
  };
  extra["easy-walk"] = copy("suitcase-carry", { kit() {}, keys: keys("suitcase-carry").map((k) => ({ ...k, armR: { dir: [-k.armL.dir[0], k.armL.dir[1], -k.armL.dir[2]], fore: [-.05, -1, .6 - k.armL.fore[2]] } })) });
  const tools = toolbox({ LIFTS, Kit }); for (const pack of PACKS) Object.assign(extra, pack({ ...tools, made: extra }));
  for (const [id, lift] of Object.entries(extra)) LIFTS[id] ||= lift;                       // if the shared file ever gets its own version, that one wins
  return Object.keys(extra);
}
