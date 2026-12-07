// Local verifier: replays every solution.txt in an output dir against its
// cube.txt with the kit's cube model and prints length + validity.
//   node check.mjs <input-dir> <output-dir>
//   e.g. node check.mjs /tmp/rubiks-kit/practice/input out
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, parseMoves } from './cube.mjs';

const [inputDir, outputDir] = process.argv.slice(2);
if (!inputDir || !outputDir) {
  console.error('usage: node check.mjs <input-dir> <output-dir>');
  process.exit(2);
}
let ok = 0, bad = 0, total = 0;
for (const id of readdirSync(inputDir).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(inputDir, id, 'cube.txt'), 'utf8').trim());
  const text = readFileSync(join(outputDir, id, 'solution.txt'), 'utf8');
  const moves = parseMoves(text);
  total += moves === null ? 0 : moves.length;
  if (moves === null) { console.log(id, 'INVALID TOKEN'); bad++; continue; }
  const solved = cube.apply(moves).isSolved();
  console.log(id, moves.length + ' moves', solved ? 'SOLVED' : 'NOT SOLVED');
  if (solved) ok++; else bad++;
}
console.log(`checked: ${ok} solved, ${bad} failed, mean length ${(total / Math.max(1, ok + bad)).toFixed(2)}`);
process.exit(bad === 0 ? 0 : 1);
