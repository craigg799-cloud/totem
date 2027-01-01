// The big barbell lifts the shared figure doesn't have.
export default ({ Kit, V, M3, GY, IRON, STEEL, gripAt, barAt, onChest, barbell, stand, SUPINE, copy, made }) => {
  const wide = (x, out, knee) => ({ at: [x, -7.4577, 0], knee: [knee, 0, 1], foot: [0, out, 0] });
  const front = (k) => ({ on: "chest", at: [-.95, 6.55 + k, 2.0], palm: [0, -1, -.25], fingers: [-1, .08, -.3], elbow: [.35, .1, 1], sho: .36, clav: .2 });          // arms folded over a bar that sits on the front of the shoulders
  return {
    "sumo-deadlift": { cam: { turn: -32, dist: 62, at: [0, -.4, 0] }, tempo: [1.8, .6, 2.4, .8], up: true, keys: [
      { hips: [0, -3.1, -1.75], pelvis: [43, 0, 0], spine: [2, 0, 0], head: [-22, 0, 0], arm: { at: [1.3, GY + 2.25, 1.15], bar: [1, 0, 0], elbow: [1, 0, -.5], sho: .2, clav: .1 }, leg: wide(3.0, 38, .95) },
      { hips: [0, -1.35, -1.3], pelvis: [34, 0, 0], spine: [2, 0, 0], head: [-18, 0, 0], arm: { at: [1.3, -4.1, 1.15], bar: [1, 0, 0], elbow: [1, 0, -.5], sho: .2, clav: .1 }, leg: wide(3.0, 38, .95) },
      { hips: [0, -.34, .05], pelvis: [-1, 0, 0], spine: [-3, 0, 0], head: [1, 0, 0], arm: { at: [1.3, -2.35, 1.7], bar: [1, 0, 0], elbow: [1, 0, -.5], sho: .24, clav: .12 }, leg: wide(3.0, 38, .8) }],
      kit(o, sk, B) { barbell(o, sk, B, { r: 2.25, w: 6.2 }); } },
    "trap-bar-deadlift": { cam: { turn: -48, dist: 60, at: [0, -.2, 0] }, tempo: [1.6, .6, 2.3, .7], up: true, keys: [
      { hips: [0, -2.95, -2.0], pelvis: [43, 0, 0], spine: [2, 0, 0], head: [-22, 0, 0], arm: { at: [2.85, GY + 2.7, .55], bar: [0, 0, -1], elbow: [1, 0, -.8], sho: .2, clav: .1 }, leg: stand(1.15, 8) },
      { hips: [0, .02, .05], pelvis: [0, 0, 0], spine: [-2, 0, 0], head: [0, 0, 0], arm: { at: [2.85, -2.05, .15], bar: [0, 0, -1], elbow: [1, 0, -.8], sho: .2, clav: .1 }, leg: stand(1.15, 8) }],
      kit(o, sk, B) { const a = gripAt(B, sk, "L"), b = gripAt(B, sk, "R"), y = (a[1] + b[1]) / 2, z = (a[2] + b[2]) / 2, P = [[4.1, 0], [1.9, 3.3], [-1.9, 3.3], [-4.1, 0], [-1.9, -3.3], [1.9, -3.3]].map(([x, q]) => [x, y - .45, z + q]); P.forEach((p, i) => Kit.rod(o, p, P[(i + 1) % 6], .16, STEEL, 10));
        for (const s of [-1, 1]) { const g = [s * 2.85, y, z]; Kit.rod(o, V.a(g, [0, 0, -.75]), V.a(g, [0, 0, .75]), .17, STEEL, 10); for (const q of [-.75, .75]) Kit.rod(o, V.a(g, [0, 0, q]), V.a(g, [s * .15, -.45, q * 2.3]), .12, STEEL, 8); Kit.rod(o, [s * 4.1, y - .45, z], [s * 6.9, y - .45, z], .2, STEEL, 12); for (const k of [4.7, 5.15]) Kit.rod(o, [s * k, y - .45, z], [s * (k + .36), y - .45, z], 2.25, IRON, 26); } } },
    "front-squat": { hands: "LR", cam: { turn: -42, dist: 56, at: [0, .4, .2] }, tempo: [2.5, .6, 1.3, .6], keys: [
      { hips: [0, .05, 0], pelvis: [1, 0, 0], spine: [-1, 0, 0], head: [0, 0, 0], armL: front(.1), armR: { ...front(-.1), at: [.95, 6.4, 2.0], fingers: [1, .08, -.3], elbow: [-.35, .1, 1] }, leg: { at: [1.6, -7.4577, 0], knee: [.42, 0, 1], foot: [0, 22, 0] } },
      { hips: [0, -5.0, -1.2], pelvis: [20, 0, 0], spine: [2, 0, 0], head: [-16, 0, 0], armL: { ...front(.1), elbow: [.35, -.25, 1] }, armR: { ...front(-.1), at: [.95, 6.4, 2.0], fingers: [1, .08, -.3], elbow: [-.35, -.25, 1] }, leg: { at: [1.6, -7.4577, 0], knee: [.64, 0, 1], foot: [0, 22, 0] } }],
      kit(o, sk, B) { barAt(o, onChest(B, sk, [0, 6.2, 1.35]), M3.v(sk.R[B.bn.spC], [1, 0, 0]), { r: 2.0, w: 5.9 }); } },
    "pause-squat": copy("barbell-squat", { tempo: [2.4, 2.4, 1.3, .6] }),
    "close-grip-bench": copy("flat-barbell-bench", { keys: [
      { ...SUPINE, arm: { at: [1.95, 4.35, -3.0], soft: 1, bar: [1, 0, 0], elbow: [.5, -.6, .6], sho: .2, clav: .08 } },
      { ...SUPINE, spine: [-6, 0, 0], arm: { at: [1.95, -.7, -1.85], bar: [1, 0, 0], elbow: [.32, -1, .5], sho: .16, clav: .05, reach: 8 } }] }),
    "push-press": { cam: { turn: -30, dist: 75, at: [0, 3.4, 0] }, tempo: [1.5, .5, 2.2, .7], up: true, keys: [
      made["barbell-press"].keys[0],
      { ...made["barbell-press"].keys[0], hips: [0, -1.15, -.25], pelvis: [6, 0, 0], head: [-2, 0, 0], arm: { ...made["barbell-press"].keys[0].arm, at: [2.45, 5.0, 1.75] }, leg: stand(1.15, 14, 0, .35) },
      { ...made["barbell-press"].keys[1], arm: { ...made["barbell-press"].keys[1].arm } }], kit: (o, sk, B) => barbell(o, sk, B, { r: 1.9 }) },
    "dead-stop-row": { cam: { turn: 122, dist: 56, at: [0, -1.5, .6] }, tempo: [.9, .4, 1.3, 1.1], up: true, keys: [
      { hips: [0, -1.55, -2.75], pelvis: [76, 0, 0], spine: [4, 0, 0], head: [-36, 0, 0], arm: { at: [2.7, GY + 2.25, 2.3], bar: [1, 0, 0], elbow: [1, 0, -.5], sho: .3, clav: .16, reach: -6 }, leg: stand(1.1, 10) },
      { hips: [0, -1.55, -2.75], pelvis: [75, 0, 0], spine: [-1, 0, 0], head: [-34, 0, 0], arm: { at: [2.7, -2.15, 1.95], bar: [1, 0, 0], elbow: [.6, .8, -1], sho: .2, clav: .06, reach: 12 }, leg: stand(1.1, 10) }],
      kit(o, sk, B) { barbell(o, sk, B, { r: 2.25 }); } },
  };
};
