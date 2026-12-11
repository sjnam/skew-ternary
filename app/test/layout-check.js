// Checks the map coordinates computed by mapLayout in index.html. For each random
// tree, and for each of its four JS maps and four DDP maps:
//   (a) vertex–edge-node segments meet only at their endpoints;
//   (b) at each vertex, the counterclockwise order of the edge nodes agrees with
//       the vertex cycle of α;
//   (c) every triangle of the barycentric subdivision, apart from those at the
//       exterior face node, has positive area.
// (c) already rules out crossings, so (a) is a second look; (b) guarantees that
// the drawing is not just some planar graph but exactly the map the program
// computed. As a bonus, it reports how small the distance between the two
// closest vertices gets (the boundary circle has radius 1).
//
//   node layout-check.js [trials=1000] [seed=1]
"use strict";
const {load, rng, pick} = require("./common");

const trials = +(process.argv[2] || 1000), seed = +(process.argv[3] || 1);
const lib = load(), rnd = rng(seed);
const cross = (ax, ay, bx, by, cx, cy) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);

function check(m) {
  const L = lib.mapLayout(m), {x, y} = L, errs = [];

  // (c)
  const out = L.fNode(L.outF);
  for (const [p, q, r] of L.tris) {
    if (p === out || q === out || r === out) continue;
    if (!(cross(x[p], y[p], x[q], y[q], x[r], y[r]) > 0)) { errs.push("c: a triangle is flipped"); break; }
  }

  // (b) going around the cycle in order, the counterclockwise turns must add up to exactly one full turn
  m.verts.forEach((c, v) => {
    const ang = c.map(p => { const u = L.eIx[lib.pipEdge(p)]; return Math.atan2(y[u] - y[v], x[u] - x[v]); });
    let turn = 0;
    for (let i = 0; i < c.length; i++) {
      let d = ang[(i + 1) % c.length] - ang[i];
      while (d <= 0) d += 2 * Math.PI;
      turn += d;
    }
    if (Math.abs(turn - 2 * Math.PI) > 1e-6) errs.push("b: order at vertex " + v);
  });

  // (a) Dividing the orientation test by the segment length turns it into a
  // distance to the line, and zero is decided with a tolerance proportional to the
  // longer segment; in crowded spots coordinates are around 10⁻⁸, so an absolute
  // tolerance won't do. Two segments on one line are judged by whether their
  // projections onto that line overlap.
  const seg = [];
  for (let v = 0; v < L.V; v++) for (const p of m.verts[v]) seg.push([v, L.eIx[lib.pipEdge(p)]]);
  outer: for (let i = 0; i < seg.length; i++) for (let j = i + 1; j < seg.length; j++) {
    const [a1, a2] = seg[i], [b1, b2] = seg[j];
    if (a1 === b1 || a1 === b2 || a2 === b1 || a2 === b2) continue;
    const la = Math.hypot(x[a2] - x[a1], y[a2] - y[a1]), lb = Math.hypot(x[b2] - x[b1], y[b2] - y[b1]);
    const tol = 1e-9 * Math.max(la, lb);
    const zA = d => Math.abs(d / la) < tol ? 0 : Math.sign(d), zB = d => Math.abs(d / lb) < tol ? 0 : Math.sign(d);
    const s1 = zA(cross(x[a1], y[a1], x[a2], y[a2], x[b1], y[b1]));
    const s2 = zA(cross(x[a1], y[a1], x[a2], y[a2], x[b2], y[b2]));
    const s3 = zB(cross(x[b1], y[b1], x[b2], y[b2], x[a1], y[a1]));
    const s4 = zB(cross(x[b1], y[b1], x[b2], y[b2], x[a2], y[a2]));
    let hit;
    if (s1 === 0 && s2 === 0) {
      const ux = x[a2] - x[a1], uy = y[a2] - y[a1], eps = tol * la * la;
      const t = w => (x[w] - x[a1]) * ux + (y[w] - y[a1]) * uy;
      const lo = Math.min(t(b1), t(b2)), hi = Math.max(t(b1), t(b2));
      hit = hi > eps && lo < ux * ux + uy * uy - eps;
    } else hit = s1 * s2 <= 0 && s3 * s4 <= 0;
    if (hit) { errs.push("a: segments cross"); break outer; }
  }

  let minD = Infinity;
  for (let i = 0; i < L.V; i++) for (let j = i + 1; j < L.V; j++)
    minD = Math.min(minD, Math.hypot(x[i] - x[j], y[i] - y[j]));
  return {errs, minD, edges: L.E};
}

let ok = 0, bad = 0;
const seen = new Set(), near = {};
for (let t = 0; t < trials; t++) {
  const args = pick(lib, rnd, t);
  seen.add(args.join(" "));
  const M = lib.planarMaps(lib.skew(args));
  for (const kind of ["js", "ddp"]) M[kind].forEach((m, j) => {
    const res = check(m);
    if (res.errs.length) { if (++bad <= 5) console.log("wrong:", kind, j, args.join(" "), res.errs.join("; ")); }
    else ok++;
    const band = Math.min(6, Math.floor(res.edges / 10));
    (near[band] = near[band] || []).push(res.minD);
  });
}
console.log(`${ok} maps passed, ${bad} wrong (${seen.size} distinct inputs)`);
for (const band of Object.keys(near).sort((a, b) => a - b)) {
  const ds = near[band].sort((a, b) => a - b);
  console.log(`  ${band * 10}–${band * 10 + 9} edges: closest two vertices — ` +
    `median ${ds[ds.length >> 1].toFixed(3)}, minimum ${ds[0].toExponential(1)}`);
}
process.exitCode = bad ? 1 : 0;
