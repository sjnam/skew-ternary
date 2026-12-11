// Checks that the calculations in index.html agree with the Go program
// skew-ternary-calc. For each random tree, both sides produce the Go program's
// entire output — the tree with all buds shown (ranks and bud numbers), the
// three conjugates, the four JS maps, and the four DDP maps — and the two are
// compared character for character.
//
//   node go-compare.js [trials=3000] [seed=1]
"use strict";
const path = require("path");
const {execFileSync} = require("child_process");
const {load, rng, pick} = require("./common");

const BIN = path.join(__dirname, "..", "..", "skew-ternary-calc");
const trials = +(process.argv[2] || 3000), seed = +(process.argv[3] || 1);
const lib = load(), rnd = rng(seed);

// follows Go's printTree exactly
function treeLines(r) {
  const out = [], ch = c => String.fromCharCode(c), pad = (d, w) => String(d).padStart(w);
  (function walk(p) {
    const nd = r.node[p];
    out.push(".".repeat(nd.rank + 8) + " " + ch(p) + ":" +
      (nd.left < 0 ? pad(-nd.left, 3) : "  " + ch(nd.left)) +
      (nd.middle < 0 ? pad(-nd.middle, 3) : " " + ch(nd.middle) + " ") +
      (nd.right < 0 ? pad(-nd.right, 3) : " " + ch(nd.right)));
    for (const q of [nd.left, nd.middle, nd.right]) if (q > 0) walk(q);
  })(r.root);
  return out;
}

function mapLines(maps, label) {
  const out = [];
  maps.forEach((m, j) => {
    out.push(`--- ${label} map for T${"+".repeat(j)} ---`, "Vertices:");
    for (const c of m.verts) out.push(c.map(p => " " + lib.pipName(p)).join(""));
    out.push("Faces:");
    for (const c of m.faces) out.push(c.map(p => " " + lib.pipName(p)).join(""));
    out.push(`(Altogether ${m.v} vertices, ${m.e} edges, ${m.f} faces, ` +
      `${m.c} component${m.c === 1 ? "" : "s"}.)`);
  });
  return out;
}

let same = 0, diff = 0;
const seen = new Set();
for (let t = 0; t < trials; t++) {
  const args = pick(lib, rnd, t);
  seen.add(args.join(" "));
  const r = lib.skew(args), M = lib.planarMaps(r);
  const got = [
    ...treeLines(r), "",
    ...[1, 2, 3].map(j => "+".repeat(j) + ":" + r.conj[j].map(a => " " + a).join("")),
    ...mapLines(M.js, "JS"), ...mapLines(M.ddp, "DDP"),
  ].join("\n") + "\n";
  const want = execFileSync(BIN, args, {encoding: "utf8"});
  if (got === want) same++;
  else if (++diff <= 3) console.log("differs:", args.join(" "));
}
console.log(`same as Go ${same}, different ${diff} (${seen.size} distinct inputs)`);
process.exitCode = diff ? 1 : 0;
