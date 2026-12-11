# Makefile for skew ternary trees.
#
#   make            # tangle + executable + typeset document
#   make tangle     # skew-ternary-calc.gw -> skew-ternary-calc.go
#   make doc        # typeset skew-ternary-calc.pdf (luatex, for luamplib)
#   make run        # run once on Knuth's example tree
#   make app        # open app/index.html in the default browser
#   make check      # compare the app's calculations with the Go program and
#                   # check the map coordinates (node)
#   make publish    # put app/index.html on sjnam.github.io/skew-ternary/
#   make clean      # delete generated files (keeps the .gw/.mp sources and app/)
#
# The sixty-eight figures are in skew-ternary-calc.mp under names fig_..., and
# luamplib draws them during typesetting, so there's no need to run mpost.
# The macros (gwebmac.tex) are found automatically in the installed texmf tree.

GTANGLE ?= gtangle
GWEAVE  ?= gweave
LUATEX  ?= luatex

NAME := skew-ternary-calc

.PHONY: all tangle doc run app check publish clean
.DEFAULT_GOAL := all

all: $(NAME) doc

tangle: $(NAME).go

$(NAME).go: $(NAME).gw types.gw
	$(GTANGLE) $(NAME).gw

$(NAME): $(NAME).go
	go build -o $(NAME)

doc: $(NAME).pdf

$(NAME).pdf: $(NAME).gw $(NAME).mp types.gw
	$(GWEAVE) $(NAME).gw && $(LUATEX) $(NAME).tex </dev/null

run: $(NAME)
	./$(NAME) A-BD B--C C--- DE-F E--- F---

app:
	open app/index.html

check: $(NAME)
	node app/test/go-compare.js 3000
	node app/test/layout-check.js 1000

publish:
	./publish.sh

clean:
	rm -f $(NAME) $(NAME).go
	rm -f $(NAME).tex $(NAME).log $(NAME).toc $(NAME).scn $(NAME).idx
