#!/usr/bin/env python3
"""Make the extra body shapes the public app blends between: light, average and heavy men and women (public/body/).

    git clone --depth 1 --filter=blob:none --sparse https://github.com/makehumancommunity/makehuman
    git -C makehuman sparse-checkout set makehuman/data/3dobjs makehuman/data/targets
    python3 tools/make_shapes.py makehuman          needs numpy and scipy

The bronze figure's mesh began as MakeHuman's base mesh. MakeHuman's base mesh and targets are released under CC0 1.0, so the shapes made here can be used
freely. Nothing from MakeHuman's program code is used. The app never needs this tool: run it again only if the mesh in body/ changes.

How it works: match every point of our mesh to MakeHuman's by its place on the skin map, find how each bone of our figure sits against MakeHuman's standing
body, then carry MakeHuman's shape changes across bone by bone. The head never changes shape, and the changes are smoothed over the shoulders."""
import json, sys, zlib
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree

if len(sys.argv) != 2: sys.exit(__doc__)
ROOT, MH = Path(__file__).resolve().parent.parent, Path(sys.argv[1]) / "makehuman/data"
OUT, META = ROOT / "public/body", json.loads((ROOT / "body/body.json").read_text())
inflate = lambda f: np.frombuffer(zlib.decompress((ROOT / "body" / f).read_bytes(), -15), np.uint8)
unzig = lambda z: np.where(z & 1, -((z + 1) >> 1), z >> 1)

# ---------- our mesh, unpacked the way js/figure3d.js does it ----------
raw, m = inflate("mesh.bin"), META["meta"]; n, nt, at = m["n"], m["ni"] // 3, 0
def wide(k, total=True):
    global at; z = raw[at:at + k].astype(np.int64) << 8 | raw[at + k:at + 2 * k]; at += 2 * k; d = unzig(z); return (np.cumsum(d) if total else d) & 65535
def thin(k):
    global at; z = raw[at:at + k].astype(np.int64); at += k; return np.cumsum(unzig(z)) & 255
pos = np.stack([m["lo"][k] + (m["hi"][k] - m["lo"][k]) * wide(n) / 65535 for k in range(3)], 1); uv = np.stack([wide(n) / 65535 for _ in range(2)], 1)
for _ in range(3): thin(n)                                            # the normals aren't needed
bone = np.stack([thin(n) for _ in range(4)], 1); w3 = np.stack([thin(n) for _ in range(3)], 1); weight = np.column_stack([w3, 255 - w3.sum(1)]) / 255
i0 = wide(nt); i1 = wide(nt * 2, False).reshape(-1, 2); tri = np.stack([i0, (i0 + i1[:, 0]) & 65535, (i0 + i1[:, 1]) & 65535], 1)
def build(name):                                                      # one of the shapes the app already has
    z = inflate(f"build-{name}.bin").reshape(6, n).astype(np.int64); return pos + np.stack([np.cumsum(unzig(z[2 * k] << 8 | z[2 * k + 1])) for k in range(3)], 1) * META["shapes"][name]["k"]
HAVE = {k: build(k) for k in ("start", "woman", "bigger")}; JOINT = {k: np.array(META["shapes"][k]["b"]) for k in HAVE}; GRIP = {k: META["shapes"][k]["g"] for k in HAVE}
NAMES, PARENT = [b["n"] for b in m["bones"]], [b["p"] for b in m["bones"]]; NB = len(NAMES); B = {k: i for i, k in enumerate(NAMES)}
skin = np.zeros((n, NB)); np.add.at(skin, (np.repeat(np.arange(n), 4), bone.ravel()), weight.ravel())
TALL, FLOOR = np.ptp(pos[:, 1]), pos[:, 1].min()

# ---------- MakeHuman's body, and its shape changes ----------
V, VT, pairs, group = [], [], set(), ""
for line in (MH / "3dobjs/base.obj").read_text().splitlines():
    p = line.split()
    if not p: continue
    if p[0] == "v": V.append([float(x) for x in p[1:4]])
    elif p[0] == "vt": VT.append([float(x) for x in p[1:3]])
    elif p[0] == "g": group = p[1]
    elif p[0] == "f" and group == "body": pairs |= {tuple(int(x) - 1 for x in q.split("/")[:2]) for q in p[1:]}
V, VT, pairs = np.array(V), np.array(VT), np.array(sorted(pairs)); u = VT[pairs[:, 1]].copy(); u[:, 1] = 1 - u[:, 1]
far, j = cKDTree(u).query(uv); good, same = far < 1e-3, pairs[j, 0]; print(f"{good.mean():.1%} of points matched")
targets = {}
def target(name):
    if name not in targets:
        a = np.zeros_like(V)
        for line in (MH / "targets" / f"{name}.target").read_text().splitlines():
            if line.strip() and line[0] != "#": q = line.split(); a[int(q[0])] = [float(x) for x in q[1:4]]
        targets[name] = a
    return targets[name]
body = lambda mix: V + sum(target(k) * v for k, v in mix.items())
both = lambda k, v: {f"armslegs/l-{k}": v, f"armslegs/r-{k}": v}

# ---------- carrying a change across ----------
hand = skin[:, B["handL"]] + skin[:, B["handR"]]
def sit(ours, theirs):                                                # where each bone's skin sits: ours = A × theirs + t
    A, t, ok, X = np.zeros((NB, 3, 3)), np.zeros((NB, 3)), [], theirs[same]
    for b in range(NB):
        for least in (.85, .6, .45):
            near = (skin[:, b] > least) & good
            if near.sum() >= 25: break
        if near.sum() < 25: ok.append(False); continue
        a, c = X[near], ours[near]; a0, c0 = a.mean(0), c.mean(0); H = (a - a0).T @ (c - c0); U, _, W = np.linalg.svd(H); R = W.T @ np.diag([1, 1, np.sign(np.linalg.det(W.T @ U.T))]) @ U.T
        A[b] = np.trace(R @ H) / ((a - a0) ** 2).sum() * R; t[b] = c0 - A[b] @ a0; ok.append(True)
    for b in range(NB):
        k = b
        for _ in range(30):
            if ok[k]: break
            k = PARENT[k] if PARENT[k] >= 0 else B["spA"]
        if not ok[b]: A[b], t[b] = A[k], t[k]
    for s in "LR": A[B["hand" + s]] = A[B["fb" + s]]
    return A, t
def joints(src, P):                                                   # a joint moves with the skin around it
    out = []
    for b in range(NB):
        p = PARENT[b]; w = skin[:, b] * (skin[:, p] if p >= 0 else 1); r = np.exp(-((HAVE[src] - JOINT[src][b]) ** 2).sum(1) / (2 * 1.1 ** 2)); w = w * r + 1e-9 * r; out.append(JOINT[src][b] + ((P - HAVE[src]) * w[:, None]).sum(0) / w.sum())
    return np.array(out)
def stand(P): P = P * (TALL / np.ptp(P[:, 1])); P[:, 1] += FLOOR - P[:, 1].min(); return P      # same height, feet on the same floor
def change(src, mix): A, _ = SIT[src]; return stand(HAVE[src] + np.einsum("nb,bij,nj->ni", skin, A, (body(mix) - LIKE[src])[same]))

key = {}; weld = np.array([key.setdefault(tuple(np.round(p * 500).astype(int)), len(key)) for p in pos]); nk = len(key); first = np.zeros(nk, int); first[weld[::-1]] = np.arange(n)[::-1]
edges = np.unique(np.sort(np.concatenate([weld[tri[:, [0, 1]]], weld[tri[:, [1, 2]]], weld[tri[:, [2, 0]]]]), 1), axis=0); edges = edges[edges[:, 0] != edges[:, 1]]; degree = np.bincount(edges.ravel(), minlength=nk)[:, None].clip(1)
def around(d): a = np.zeros_like(d); np.add.at(a, edges[:, 0], d[edges[:, 1]]); np.add.at(a, edges[:, 1], d[edges[:, 0]]); return a / degree
def normals(P): f = np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]]); a = np.zeros((nk, 3)); [np.add.at(a, weld[tri[:, k]], f) for k in range(3)]; return (a / (np.linalg.norm(a, axis=1)[:, None] + 1e-9))[weld]
head = skin[:, B["head"]]; fixed = np.clip(hand + skin[:, B["footL"]] + skin[:, B["footR"]] + head, 0, 1)
def tidy(src, P):                                                     # the head only moves with its joint, and changes flow smoothly over the shoulders
    J0, J1, d = JOINT[src], joints(src, P), P - HAVE[src]; d = d * (1 - head[:, None]) + head[:, None] * (J1 - J0)[B["head"]]
    near = np.max([np.clip((2.3 - np.linalg.norm(HAVE[src] - J0[B["ua" + s]], axis=1)) / 1.2, 0, 1) for s in "LR"], axis=0); w = (np.clip(near + .25, 0, 1) * (1 - fixed))[first][:, None]; D = d[first]
    for _ in range(40): D = D + (around(D) - D) * w * .7
    return HAVE[src] + D[weld]
def lines(src):                                                       # the sculpted muscle lines, as a height along the skin
    A, t = SIT[src]; P = np.einsum("nb,nbj->nj", skin, np.einsum("bij,nj->nbi", A, LIKE[src][same]) + t[None]); N = normals(HAVE[src]); r = np.einsum("ij,ij->i", HAVE[src] - P, N); r[(hand > .3) | ~good | (head > .5)] = 0; return np.clip(r, -.09, .09)[:, None] * N
def thicker(src, P):                                                  # everything a quarter further from its bone, a bit less below the knee and elbow
    J, d = joints(src, P), np.zeros_like(P); seg = {"hips": ("hips", "spA", 1), "spA": ("spA", "spB", 1), "spB": ("spB", "spC", 1), "spC": ("spC", "neck", .95), "neck": ("neck", "head", .35)}
    for s in "LR": seg |= {"thigh" + s: ("thigh" + s, "shin" + s, 1), "shin" + s: ("shin" + s, "foot" + s, .55), "ua" + s: ("ua" + s, "fa" + s, .95), "fa" + s: ("fa" + s, "hand" + s, .6), "fb" + s: ("fa" + s, "hand" + s, .5), "sho" + s: ("clav" + s, "ua" + s, .75), "clav" + s: ("spC", "neck", .8)}
    for k, (a, b, f) in seg.items(): v = J[B[b]] - J[B[a]]; x = np.clip((P - J[B[a]]) @ v / (v @ v), -.3, 1.3)[:, None]; d += skin[:, B[k]][:, None] * f * (P - (J[B[a]] + x * v))
    return d * .25

# ---------- the recipes ----------
FM, FP, MM, MP = ("macrodetails/universal-female-young-", "macrodetails/proportions/female-young-", "macrodetails/universal-male-young-", "macrodetails/proportions/male-young-"); IDEAL = "-idealproportions"
F0, M0 = {"macrodetails/caucasian-female-young": 1, "pelvis/bulge-decr": 1}, {"macrodetails/caucasian-male-young": 1, "pelvis/bulge-decr": 1}
of = lambda base, mm, mp, size: {**base, mm + size: 1, mp + size + IDEAL: .5}
LIKE = {"woman": body({**F0, FM + "maxmuscle-averageweight": .75, FM + "averagemuscle-averageweight": .25, FP + "maxmuscle-averageweight" + IDEAL: .9, "stomach/stomach-tone-incr": .8, **both("upperleg-muscle-incr", .4), **both("upperarm-shoulder-muscle-incr", .35), "torso/torso-muscle-dorsi-incr": .3}),
        "start": body(of(M0, MM, MP, "averagemuscle-averageweight"))}
SIT = {k: sit(HAVE[k], LIKE[k]) for k in LIKE}; LINES = {k: lines(k) for k in LIKE}; start = HAVE["start"]
soft = lambda legs, arms, tone, seat: {"stomach/stomach-tone-decr": tone, **both("upperleg-fat-incr", legs), **both("upperarm-fat-incr", arms), "buttocks/buttocks-volume-incr": seat}
f_avg = change("woman", of(F0, FM, FP, "averagemuscle-averageweight")); f_fat = change("woman", {**of(F0, FM, FP, "averagemuscle-maxweight"), **soft(.12, .2, .5, .25)})
m_fat = start + .5 * (HAVE["bigger"] - start + .2 * LINES["start"]) + .9 * (change("start", {**M0, MM + "averagemuscle-maxweight": 1, **soft(.15, .2, .4, .2)}) - start)
f_avg, f_fat, m_fat = tidy("woman", f_avg), tidy("woman", f_fat), tidy("start", m_fat)
WHOLE = {"f-avg": ("woman", f_avg), "f-fat": ("woman", f_fat), "f-slim": ("woman", tidy("woman", change("woman", of(F0, FM, FP, "averagemuscle-minweight")))), "m-slim": ("start", tidy("start", change("start", of(M0, MM, MP, "averagemuscle-minweight")))), "m-fat": ("start", m_fat)}
MOVES = {"f-soft": -LINES["woman"], "m-soft": -LINES["start"], "f-thick": thicker("woman", f_avg + 1.2 * (f_fat - f_avg)), "m-thick": thicker("start", start + 1.2 * (m_fat - start))}

def save(name, d):
    top = float(np.abs(d).max()); q = np.round(d / top * 1023).astype(int); planes = []
    for c in range(3): e = np.diff(q[:, c], prepend=0); z = np.where(e < 0, -2 * e - 1, 2 * e).astype(np.uint16); planes += [(z >> 8).astype(np.uint8), (z & 255).astype(np.uint8)]
    co = zlib.compressobj(9, zlib.DEFLATED, -15); data = co.compress(np.concatenate(planes).tobytes()) + co.flush(); (OUT / f"shape-{name}.bin").write_bytes(data); return {"k": round(top / 1023, 7)}, len(data)
def litres(P): a, b, c = P[tri[:, 0]], P[tri[:, 1]], P[tri[:, 2]]; return np.einsum("ij,ij->i", a, np.cross(b, c)).sum() / 6
OUT.mkdir(exist_ok=True); info = {}
for name, (src, P) in WHOLE.items():
    P = stand(P); info[name], size = save(name, P - pos); J = joints(src, P); info[name] |= {"b": J.round(3).tolist(), "g": {s: (np.array(GRIP[src][s]) + J[B["hand" + s]] - JOINT[src][B["hand" + s]]).round(4).tolist() for s in "LR"}}; print(f"{name:8} {size:6} bytes, {litres(P):.1f} litres at 175 cm")
for name, d in MOVES.items(): info[name], size = save(name, d); print(f"{name:8} {size:6} bytes")
(OUT / "shapes.json").write_text(json.dumps(info, separators=(",", ":")))
