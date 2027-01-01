// The woman's sports top, and a smoother edge on her shorts. The shared figure paints a simple top; this paints a better one over the same body, without touching the shared file.
// It takes the figure's own drawing code, swaps a few lines, and hands it back. If that file ever changes so a line can't be found, the simple top stays and nothing breaks.
// The shape is measured on the woman's body standing square with her arms down. Every point of the skin remembers its place there, so the top stays put on every body size and in every move.
// Units are the figure's own: 1 is 10 cm, x is out from the middle, y is up and z is forwards. vQ.w is how far out the point is with the arms held away, which tells arm from side.
const SQUARE = { arm: { dir: [.33, -1, 0], fore: [.04, -1, .33] } };
const TOP = `
float oval(vec3 p,vec3 r){vec3 k=p/r;return (dot(k,k)-1.)/max(1.,length(k/r)*2.);}
float topEdge(vec3 q){q.x=abs(q.x);float back=smoothstep(.20,-.30,q.z),v=q.y-5.5;
float neck=mix(oval(vec3(q.x,min(q.y-6.05,0.),0),vec3(.80,.78,1)),oval(vec3(q.x,min(q.y-6.72,0.),0),vec3(.85,.85,1)),back);
float arm=mix(oval(q-vec3(2.,5.55,.2),vec3(.95,q.y>5.55?1.35:.96,1)),oval(vec3(q.x-1.95-.35*v,v,q.z+.2),vec3(1.37,v>0.?1.37:.90,3)),back);
return min(min(neck,arm),q.y-3.70);}
float topCut(vec4 q,vec3 n){n=normalize(n);vec2 h=vec2(.01,0.);float e=topEdge(q.xyz);vec3 g=(vec3(topEdge(q.xyz+h.xyy),topEdge(q.xyz+h.yxy),topEdge(q.xyz+h.yyx))-e)/h.x;g-=n*dot(g,n);return abs(q.w)>1.8||q.y>6.9?-1.:e/max(.25,length(g));}`;
export const SWAPS = {
  vert: [["layout(location=4)in vec4 aW;", "layout(location=4)in vec4 aW;layout(location=5)in vec4 aQ;layout(location=6)in vec3 aM;out vec4 vQ;out vec3 vM;"], ["vT=aT;", "vT=aT;vQ=aQ;vM=aM;"]],
  frag: [["void main(){vec3 N=", `in vec4 vQ;in vec3 vM;${TOP}
void main(){float te=uTop>.5?topCut(vQ,vM):-1.,tw=min(.06,fwidth(te)*.75+1e-4),tp=smoothstep(-tw,tw,te);vec3 N=`],
  ["*1.3*uBump;", "*1.3*uBump*(1.-.8*tp);"],
  ["float ao=s.z;", "float ao=mix(s.z,1.,.85*tp);"],
  [/if\(uTop>\.5[^]*?\}float glow=/, "if(uTop>.5&&vQ.y<3.2&&vQ.y>-2.5){float a=0.,b=0.;for(int k=0;k<49;k++){ivec2 q=i+ivec2(k%7,k/7)-3;float w=max(0.,1.-length(vec2(q)-p)/3.5);w*=w;b+=w;a+=int(texelFetch(uIds,clamp(q,ivec2(0),ivec2(1023)),0).r*255.+.5)>>6==1?w:0.;}a/=b;float e=clamp(fwidth(a)*.7,.02,.3);cl=smoothstep(.5-e,.5+e,a);}float glow="],
  ["float grn=1.-cl*", "float hem=tp*(1.-smoothstep(.07-tw,.07+tw,te)),band=tp*(1.-smoothstep(.26,.27,vQ.y-3.70));float grn=1.-cl*"],
  ["mk.x*=grn;", "mk.x*=grn;glow*=1.-.85*hem;cl=max(cl,tp);"],
  ["al=mix(al,uCloth,cl);", "al=mix(al,uCloth*(1.+.5*max(hem,band)),cl);"]],
};
const swap = (text, list) => list.reduce((t, [from, to]) => { if (t === null || (typeof from === "string" ? !t.includes(from) : !from.test(t))) return null; return t.replace(from, () => to); }, text);
export const dressed = (vert, frag) => { const v = swap(vert, SWAPS.vert), f = swap(frag, SWAPS.frag); return v && f ? [v, f] : null; };

const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let cloth = null;
// Which points lie under the top, who their neighbours are, and how much each is eased. Points that share a place on the body move as one.
function study(mod, B) {
  const P = B.pos, key = new Map(), id = new Int32Array(B.n), at = []; for (let i = 0; i < B.n; i++) { const k = [0, 1, 2].map((c) => Math.round(P[i * 3 + c] * 500)).join(); if (!key.has(k)) { key.set(k, at.length); at.push(i); } id[i] = key.get(k); }
  let tip = 0; for (const i of at) if (P[i * 3] > .5 && P[i * 3 + 1] > 4 && P[i * 3 + 1] < 5 && P[i * 3 + 2] > P[tip * 3 + 2]) tip = i;
  const near = at.map(() => new Set()), tris = []; for (let q = 0; q < B.idx.length; q += 3) { const t = [id[B.idx[q]], id[B.idx[q + 1]], id[B.idx[q + 2]]]; t.forEach((a, k) => { near[a].add(t[(k + 1) % 3]); near[a].add(t[(k + 2) % 3]); }); }
  const w = at.map((i) => { const [x, y, z] = [Math.abs(P[i * 3]), P[i * 3 + 1], P[i * 3 + 2]]; return { point: 1 - step(.25, .95, Math.hypot(x - P[tip * 3], y - P[tip * 3 + 1], z - P[tip * 3 + 2])), strap: step(.25, .6, x) * (1 - step(1.15, 1.7, x)) * step(5.2, 5.6, y) * (1 - step(6.6, 6.9, y)) * step(-.6, -.1, z), skin: (1 - step(1.55, 1.8, x)) * step(3.7, 3.95, y) * (1 - step(5.1, 5.6, y)) }; });
  const all = at.map((_, k) => k).filter((k) => w[k].point > 0 || w[k].strap > 0 || w[k].skin > 0), in2 = new Set(all); for (let q = 0; q < B.idx.length; q += 3) { const t = [id[B.idx[q]], id[B.idx[q + 1]], id[B.idx[q + 2]]]; if (t.some((k) => in2.has(k))) tris.push(t); }
  const twins = at.map(() => []); id.forEach((k, i) => twins[k].push(i)); const used = new Set(tris.flat()); for (const k of all) { used.add(k); near[k].forEach((j) => used.add(j)); } return { mod, B, points: [...used].flatMap((k) => twins[k]), at, near: near.map((s) => [...s]), w, all, tris, twins, every: at.map((_, k) => k), skin: Array.from({ length: B.idx.length / 3 }, (_, q) => [0, 1, 2].map((c) => id[B.idx[q * 3 + c]])) };
}
// Where every point goes when a body stands square. B has the points, the joints and how each joint pulls on each point.
function stand(mod, B, which) {
  const { m } = mod.solvePose(B, SQUARE), out = new Float32Array(B.n * 3);
  for (const i of which) { const [x, y, z] = B.pos.subarray(i * 3, i * 3 + 3); for (let k = 0; k < 4; k++) { const w = B.bw[i * 4 + k] / 255, j = B.bi[i * 4 + k] * 12; if (w) for (let c = 0; c < 3; c++) out[i * 3 + c] += w * (m[j + c * 4] * x + m[j + c * 4 + 1] * y + m[j + c * 4 + 2] * z + m[j + c * 4 + 3]); } } return out;
}
// Cloth lies smoother than skin: it goes straight over the hollow by the collar bone. So the body under the top is eased a little, as she stands. Changes the points and the way they face.
export function smooth(B, nor) {
  if (!cloth) return; const { mod, at, near, w, all, tris, twins, points } = cloth, pos = B.pos, next = new Float32Array(all.length * 3);
  // Each round moves a point part of the way to the middle of its neighbours. way: only move in and out of the body, never along it, so the skin's pattern and the edges of the top stay where they were.
  const ease = (a, which, times, way) => { const some = all.filter((k) => w[k][which] > 0); for (let n = 0; n < times; n++) {
    some.forEach((k, q) => { const i = at[k] * 3, list = near[k], by = .6 * w[k][which]; let x = 0, y = 0, z = 0; for (const j of list) { const p = at[j] * 3; x += a[p]; y += a[p + 1]; z += a[p + 2]; } x = (x / list.length - a[i]) * by; y = (y / list.length - a[i + 1]) * by; z = (z / list.length - a[i + 2]) * by; if (way) { const out = x * way[i] + y * way[i + 1] + z * way[i + 2]; x = out * way[i]; y = out * way[i + 1]; z = out * way[i + 2]; } next[q * 3] = a[i] + x; next[q * 3 + 1] = a[i + 1] + y; next[q * 3 + 2] = a[i + 2] + z; });
    some.forEach((k, q) => { for (const i of twins[k]) { a[i * 3] = next[q * 3]; a[i * 3 + 1] = next[q * 3 + 1]; a[i * 3 + 2] = next[q * 3 + 2]; } }); } };
  const was = stand(mod, { ...cloth.B, ...B }, points), now = was.slice(), way = nor.slice(); facing(now, way, all, tris); ease(now, "strap", 20, way); ease(now, "point", 10);
  for (const k of all) { const o = at[k] * 3, by = [0, 1, 2].map((c) => pos[o + c] + now[o + c] - was[o + c]); for (const i of twins[k]) pos.set(by, i * 3); }
  facing(pos, nor, all, tris); ease(nor, "skin", 4); for (const k of all) for (const i of twins[k]) { const l = Math.hypot(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]) || 1; for (let c = i * 3; c < i * 3 + 3; c++) nor[c] /= l; }
}
// Which way the skin faces at each of these points.
function facing(pos, nor, list, tris) {
  const { at, twins } = cloth, sum = new Float32Array(at.length * 3);
  for (const [i, j, k] of tris) { const a = at[i] * 3, b = at[j] * 3, c = at[k] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [i, j, k]) { sum[q * 3] += x; sum[q * 3 + 1] += y; sum[q * 3 + 2] += z; } }
  for (const k of list) { const l = Math.hypot(sum[k * 3], sum[k * 3 + 1], sum[k * 3 + 2]) || 1; for (const i of twins[k]) { nor[i * 3] = sum[k * 3] / l; nor[i * 3 + 1] = sum[k * 3 + 1] / l; nor[i * 3 + 2] = sum[k * 3 + 2] / l; } }
}
// Where every point of the woman is when she stands square, and which way it faces there. Also readies smooth().
export function measure(mod, W) {
  cloth = study(mod, W); smooth(W, W.nor); const flat = stand(mod, W, W.pos.slice(0, W.n).keys()), way = new Float32Array(W.n * 3), place = new Float32Array(W.n * 4);
  for (let i = 0; i < W.n; i++) place.set([...flat.subarray(i * 3, i * 3 + 3), W.pos[i * 3]], i * 4); facing(flat, way, cloth.every, cloth.skin); return { place, way };
}

// mod: the shared figure, just started. Gives false if the simple top had to stay.
export function dress(mod) {
  const { S, builds } = mod.Body3D, gl = S.gl, W = builds.woman, code = {}, old = S.prog.body; if (!W) return false;
  for (const h of gl.getAttachedShaders(old.p)) code[gl.getShaderParameter(h, gl.SHADER_TYPE) === gl.VERTEX_SHADER ? "vert" : "frag"] = gl.getShaderSource(h);
  const made = dressed(code.vert, code.frag); if (!made) return false; try { S.prog.body = S.link(...made); } catch (e) { S.prog.body = old; return false; }
  const { place, way } = measure(mod, W), extra = [[5, S.buf(place), 4], [6, S.buf(way), 3]], plain = S.vaFor.bind(S);
  S.vaFor = (B) => { const had = S.vas.has(B), v = plain(B); if (had) return v; gl.bindVertexArray(v); for (const [i, b, n] of extra) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); } gl.bindVertexArray(null); return v; };
  return true;
}
