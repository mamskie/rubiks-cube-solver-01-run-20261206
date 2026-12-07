// Rubik's Cube solver entry for make.fun rubiks-cube-solver-01-run-20261206.
//
// Strategy (see README.md for the full write-up):
//   1. Build Kociemba's two-phase tables once (initTables).
//   2. Per cube, first find a guaranteed solution with solve(first: true,
//      maxLength: 22) — the house baseline's behaviour, so an answer always
//      exists even if the improvement search finds nothing.
//   3. Then keep searching for a shorter solution with solve(first: false),
//      stopping early when a solution of TARGET moves or shorter is found,
//      or when the per-cube node budget is spent. Keep whichever of the two
//      solutions is shorter.
//
// Determinism: the search is budgeted purely by counted search nodes, never
// by the wall clock (the rules require two executions to write identical
// bytes). No Date, no Math.random, no environment-dependent branching.
// Worst-case work: 10 cubes x (first solution + 20,000,000 nodes) —
// about 10 s on this machine, far inside the 60 s wall for the whole set.
//
// Run locally on the practice set:
//   mkdir -p out && MAKEFUN_INPUT_DIR=/tmp/rubiks-kit/practice/input \
//     MAKEFUN_OUTPUT_DIR=out node main.ts
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Stop improving a cube once a solution this short (or shorter) is found. */
const TARGET = 18;
/** Node budget for the improvement search of one cube (deterministic). */
const IMPROVE_NODES = 20000000;

initTables();
for (const id of readdirSync(I).sort()) {
  const dir = join(I, id);
  let text = '';
  try {
    if (!statSync(dir).isDirectory()) continue;
    const cube = Cube.fromFacelets(readFileSync(join(dir, 'cube.txt'), 'utf8').trim());
    if (cube !== null) {
      const safe = solve(cube, { maxLength: 22, first: true });
      let best = safe.moves ?? [];
      const improved = solve(cube, { maxLength: 22, nodes: IMPROVE_NODES, first: false, target: TARGET });
      if (improved.moves !== null && improved.moves.length < best.length) best = improved.moves;
      text = best.map(moveName).join(' ');
    }
  } catch {
    // Any per-instance failure still leaves a well-formed (empty) answer so
    // the other instances are unaffected.
    text = '';
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), text + '\n');
}
