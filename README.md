# Rubik's Cube Solver — make.fun bounty entry

**Bounty:** Build the best Rubik's Cube solver, 6 December 2026
(`rubiks-cube-solver-01-run-20261206`, $150 USDC, 50 places paid).
**Entry:** `main.ts` at the repository root, run by the harness as
`node /bot/main.ts` on Node 22. Pure JavaScript/TypeScript, no dependencies,
no network, nothing installed before the program runs.

## What the program does

For each of the 10 instances (`/input/<id>/cube.txt`, a 54-letter facelet
string in Kociemba's order, faces U R F D L B) it writes
`/output/<id>/solution.txt`: a space-separated move string in the half-turn
metric (`U`, `U2`, `U'`, …), which the checker replays on the cube.

## Algorithm — Kociemba's two-phase algorithm, with a budgeted shortener

The solver is Herbert Kociemba's two-phase algorithm, as implemented by
cubejs 1.3.2 (see `NOTICE` / `LICENSE` — MIT, Petri Lehtinen and Ludovic
Fernandez). Phase 1 drives the cube into the subgroup `<U, D, R2, F2, L2, B2>`
using pruning tables over the flip / twist / slice coordinates; phase 2
finishes inside that subgroup. Tables are built once at startup
(`initTables`, ~1.4 s) and shared by all 10 cubes.

The entry differs from the house baseline (`two-phase 1.0.0`, which stops at
its **first** solution of at most 22 moves) in how the search budget is
spent — this is the whole point of the entry:

1. **Safety solution first.** `solve(first: true, maxLength: 22)` — the
   baseline's behaviour — so every cube always has a valid answer, even if
   the improvement search finds nothing.
2. **Improvement search.** `solve(first: false, …)` keeps searching after
   the first solution for shorter ones, up to a fixed **node budget of
   20,000,000 search nodes per cube**, and stops early as soon as a solution
   of **18 moves or shorter** is found (the `target` option added to
   `twophase.mjs`; the only change to the kit's solver file). The shorter of
   the two solutions is written out.

## Why this design (what was measured, not guessed)

All measurements are on the kit's practice set (10 cubes, scramble lengths
16–18, par = scramble length − 2) and on a fresh set of 20 random scrambles
drawn with the kit generator's own distribution. Scoring per cube is
`200 + 800 · min(1, par/moves)²`; the score is 1,000 × the mean.

| Solver | Practice mean length | Practice score | Fresh-20 score |
| --- | --- | --- | --- |
| House baseline (first solution ≤ 22) | 21.8 | 585,405 | 572,500 |
| Continued search, 3M nodes/cube | 20.5 | ~632,000 | — |
| Continued search, 10M nodes/cube | 20.1 | ~650,000 | — |
| **This entry (20M nodes/cube, stop at ≤ 18)** | **19.7** | **667,388** | **648,400** |

Ideas that were tried and **rejected** because they measured worse per node
on the same sets (details in the build notes):

- **More nodes (30M → 60M per cube):** identical lengths — the search
  plateaus; the enumeration order, not the budget, is the limit.
- **Whole-cube rotations (best of 24 orientations, or 3 axis choices):**
  best-of-24 first solutions average 21.0 moves but cost ~64M nodes for the
  set; splitting the budget across orientations scored lower (640–650)
  than one deep search per cube.
- **Randomised move-order restarts (6×5M, 3×10M):** 658–664, slightly
  worse than one 30M run (667).
- **Exhaustive short-solution search (maxLength ≤ 17):** far too slow —
  proving no ≤17 solution exists costs orders of magnitude more nodes.

## Determinism and limits

- The search is budgeted **purely by counted nodes, never by the wall
  clock** (no `Date`, no `Math.random`, no environment-dependent branch),
  so two executions write byte-identical outputs, as the rules require.
- Worst-case work is ~195M nodes for the whole set: ~10 s locally
  (table build ~1.4 s + ~8.5 s search), well inside the 60 s wall; even at
  3× sandbox slowdown it stays under ~30 s.
- Repository is ~30 KB total, far under the 1 MiB limit. No secrets, no
  network, no files read outside `/bot`, `/input`, `/output`.

## Files

| File | What it is |
| --- | --- |
| `main.ts` | Driver: reads each `cube.txt`, safety solve + improvement search, writes `solution.txt`. |
| `cube.mjs` | The kit's cubie model (facelet string ↔ cubie state, 18 moves). Verbatim from the kit. |
| `twophase.mjs` | Kociemba two-phase solver (cubejs 1.3.2 port from the kit) + the `target` early-stop option. |
| `check.mjs` | Local verifier: replays every `solution.txt` and reports length / solved-or-not. |
| `LICENSE`, `NOTICE` | MIT licence and cubejs attribution. |

## Run it locally

```sh
# practice set
mkdir -p out && MAKEFUN_INPUT_DIR=/tmp/rubiks-kit/practice/input \
  MAKEFUN_OUTPUT_DIR=out node main.ts
node check.mjs /tmp/rubiks-kit/practice/input out

# official local grade (needs the kit unpacked somewhere, e.g. /tmp/rubiks-kit)
node /tmp/rubiks-kit/cli/makefun.mjs grade-local --kit /tmp/rubiks-kit \
  --bot . --driver process
```

## Test results (this machine, Node v24.22.1)

- Practice set: **10/10 solved**, lengths 20, 20, 20, 20, 19, 20, 21, 18, 19,
  20 (mean 19.7), score **667,388** vs house baseline 585,405 (official
  `grade-local --driver process`: slowest execution 11.2 s of the 60 s wall,
  L1 regrade reproduced byte for byte, size 32,140 bytes over 6 files).
  Total run ~10 s.
- Fresh random set (20 scrambles, same 16–18-move distribution, seed
  `20261207`): **20/20 solved**, mean length 19.90 vs baseline 21.80,
  score 648,400 vs baseline 572,500.
- Determinism: two runs on the practice set produce byte-identical outputs
  (verified with `diff -r`).
