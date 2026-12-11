// Things both checks share: extracting the calculations from index.html, random
// numbers, and random skew ternary trees.
"use strict";
const fs = require("fs");
const path = require("path");

const HTML = path.join(__dirname, "..", "index.html");

// The calculations run from the top of <script> up to "Layout" (the tree drawing).
// Nothing there touches the DOM, so it runs unchanged under node.
function load(html = HTML) {
  const src = fs.readFileSync(html, "utf8");
  const a = src.indexOf('"use strict";', src.indexOf("<script>"));
  const b = src.indexOf("/* ══════════ Layout");
  if (a < 0 || b < 0) throw new Error("could not find the calculations in " + html);
  return new Function(src.slice(a, b) +
    "; return {skew, planarMaps, mapLayout, pip, pipEdge, pipName, ROOT};")();
}

// mulberry32. At first this was a linear congruential generator using
// seed*1103515245, but the product exceeded 2⁵³ and mangled the low bits, so 9000
// runs produced only 391 distinct trees.
function rng(seed) {
  return k => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return Math.floor(((t ^ t >>> 14) >>> 0) / 4294967296 * k);
  };
}

// A skew ternary tree with n nodes. Attaching nodes only to empty slots of
// nonnegative rank always gives a skew tree. Node names are chosen at random
// from ‘@’ through ‘~’, and the order of the arguments is shuffled too.
function randomTree(rnd, n) {
  const codes = [];
  for (let c = 64; c <= 126; c++) codes.push(c);
  for (let i = codes.length - 1; i > 0; i--) {
    const j = rnd(i + 1);
    [codes[i], codes[j]] = [codes[j], codes[i]];
  }
  const names = codes.slice(0, n).map(c => String.fromCharCode(c));
  const kids = names.map(() => ["-", "-", "-"]);
  const slots = [[0, 0, -1], [0, 1, 0], [0, 2, 1]];
  for (let i = 1; i < n; i++) {
    const ok = slots.map((s, ix) => ix).filter(ix => slots[ix][2] >= 0);
    const [p, s, rk] = slots.splice(ok[rnd(ok.length)], 1)[0];
    kids[p][s] = names[i];
    slots.push([i, 0, rk - 1], [i, 1, rk], [i, 2, rk + 1]);
  }
  const args = names.map((v, i) => v + kids[i].join(""));
  for (let i = args.length - 1; i > 0; i--) {
    const j = rnd(i + 1);
    [args[i], args[j]] = [args[j], args[i]];
  }
  return args;
}

// Pick a tree with 1 to 63 nodes, replacing it on odd trials by one of its
// conjugates. Conjugates have shapes the generator above seldom makes (trees with
// low ranks near the root).
function pick(lib, rnd, t) {
  let args = randomTree(rnd, 1 + rnd(63));
  if (t % 2) args = lib.skew(args).conj[1 + rnd(3)];
  return args;
}

module.exports = {load, rng, randomTree, pick};
