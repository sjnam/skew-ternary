# Skew Ternary Trees

A Go port, written in Korean with [GWEB](https://github.com/sjnam/gweb), of Don Knuth's
[skew-ternary-calc](https://www-cs-faculty.stanford.edu/~knuth/programs/skew-ternary-calc.w).
Given a skew ternary tree, it computes the tree's three conjugates and the
nonseparable planar maps that correspond to all four.

**[Try the interactive version](https://sjnam.github.io/skew-ternary/)** (in English), or
[read the typeset program](skew-ternary-calc.pdf) (in Korean).

## What is a skew ternary tree?

Give the root of a ternary tree rank 0, and give the left, middle, and right children of
a node of rank *r* the ranks *r*−1, *r*, and *r*+1. The tree is *skew* if no node has
negative rank.

## Usage

Building requires Go and GWEB; typesetting the document also requires LuaTeX.

```sh
make        # build the program and the PDF
make run    # run Knuth's example
./skew-ternary-calc A-BD B--C C--- DE-F E--- F---
```

Each argument describes one node: its name, followed by its left, middle, and right
children, with `-` for an empty child.

## Interactive page

[app/index.html](app/index.html) draws the tree, its conjugates, and their planar maps,
and steps through the proof that skew ternary trees come in families of four conjugates.

```sh
make app    # open the page in a browser
make check  # compare it with the Go program and check the map drawings (needs Node.js)
```

## Source

Edit [skew-ternary-calc.gw](skew-ternary-calc.gw) for the program and text, and
[skew-ternary-calc.mp](skew-ternary-calc.mp) for the figures. The Go code is generated.
