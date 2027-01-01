// The same move with the other arm and leg, for anything done one side at a time. A move shows its left side unless it says side: "R".
const flip = (v) => [-v[0], ...v.slice(1)], turn = (e) => [e[0], -e[1], -e[2]], DIRECTIONS = ["at", "bar", "elbow", "dir", "fore", "palm", "fingers", "knee"];
const limb = (a) => Object.fromEntries(Object.entries(a).map(([k, v]) => [k, DIRECTIONS.includes(k) ? flip(v) : v]));
function pose(p) {
  const q = { ...p }; for (const k of ["armL", "armR", "legL", "legR"]) delete q[k]; if (p.hips) q.hips = flip(p.hips); for (const k of ["pelvis", "spine", "head"]) if (p[k]) q[k] = turn(p[k]);
  for (const part of ["arm", "leg"]) { if (p[part + "R"]) q[part + "L"] = limb(p[part + "R"]); if (p[part + "L"]) q[part + "R"] = limb(p[part + "L"]); } return q;
}
// The kit is drawn for the original side and then flipped, so it works for every move as it is.
export const mirrored = (L) => ({ ...L, hands: L.hands === "L" ? "R" : L.hands === "R" ? "L" : L.hands, cam: { ...L.cam, turn: -(L.cam.turn || 0), at: flip(L.cam.at) }, keys: L.keys.map(pose), kit(o, sk, B) {
  const other = Object.fromEntries(Object.entries(B.bn).map(([name, i]) => [i, B.bn[name.replace(/[LR]$/, (s) => (s === "L" ? "R" : "L"))] ?? i])), H = sk.H.map((_, i) => flip(sk.H[other[i]])), R = sk.R.map((_, i) => sk.R[other[i]].map((v, k) => ([1, 2, 3, 6].includes(k) ? -v : v))), bits = [];
  L.kit(bits, { ...sk, H, R }, B); for (let i = 0; i < bits.length; i++) o.push(i % 10 === 0 || i % 10 === 3 ? -bits[i] : bits[i]);
} });
