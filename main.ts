// Entry for make.fun's "Build the best nonogram solver" bounty
// (nonogram-solver-01, run 20261202). Runs as `node /bot/main.ts` under
// Node 22 type stripping: this file is plain JavaScript (erasable syntax
// only, no build step), importing two ES modules vendored from the kit's
// house baseline (baselines/line-guess in the official kit; Apache-2.0 /
// MIT — see LICENSE and NOTICE in this repo):
//
//   puzzle.mjs    official puzzle.txt / solution.txt format handling
//   nonogram.mjs  exact line solving (arc consistency), probing
//                 (singleton consistency) and depth-first search
//
// Engine: depth-first search over lineSolve propagation with probing at
// every node. Probing is what cracks the 40-50 tier (on the kit's practice
// set it takes i005 from >25 s unsolved to ~1.6 s). The house baseline only
// line-solves plus up to 100 shallow, non-nested guesses, so this entry is
// strictly stronger wherever search finishes.
//
// Determinism (the grader runs the program twice and demands byte-identical
// output): the search is a pure function of the puzzle, and its per-instance
// budget is counted in line-solve work units, never in wall-clock time, so
// budgets cannot make two runs diverge. No randomness, no clock reads, no
// environment reads in the solving path (the two env vars below only select
// the input/output directories, exactly as the house baseline does).
//
// Budgets: one 60-second wall is shared by all 10 instances and a run past
// the wall scores nothing at all, so each tier gets a work budget sized to
// keep the worst-case total comfortably inside the wall at the measured
// rate of ~26k work units/second (probing search, this machine class):
//   side <= 30 ->  60,000 work (practice instances finish in ~1k)
//   side <= 50 -> 160,000 work (hardest practice instance needs ~76k)
//   side  > 50 ->  60,000 work (best effort; see README for the honest
//                  status of the 60-70 tier — at 1,000,000 work the
//                  practice big tier still does not solve, so a larger
//                  budget would only eat the safety margin)
// Worst-case total ~680k work units ≈ 26 s at 26k work/s; the measured
// grade-local executions took 12.4 s / 12.2 s of the 60 s wall. An instance whose search runs
// out of budget is answered with its line-solve partial grid (unknown cells
// written empty) — format-valid, like the baseline's unsolved answers.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gridText, readPuzzle } from './puzzle.mjs';
import { lineSolve, search } from './nonogram.mjs';

function budgetFor(puzzle) {
  const side = Math.max(puzzle.width, puzzle.height);
  if (side <= 30) return 60000;
  if (side <= 50) return 160000;
  return 60000;
}

function solveOne(text) {
  const puzzle = readPuzzle(text);
  const r = search(puzzle, { limit: 1, budget: budgetFor(puzzle), probing: true });
  if (r.solutions.length > 0) return gridText(puzzle, r.solutions[0]);
  const grid = new Int8Array(puzzle.width * puzzle.height);
  lineSolve(puzzle, grid);
  return gridText(puzzle, grid);
}

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
for (const id of readdirSync(I).sort()) {
  const text = readFileSync(join(I, id, 'puzzle.txt'), 'utf8');
  let out;
  try {
    out = solveOne(text);
  } catch {
    // Last-resort format-valid answer: parse just the "<width> <height>"
    // header and emit an all-empty grid of that size. Never expected with
    // the official format; it only keeps one bad instance from voiding
    // the other nine.
    const [w, h] = text.split('\n', 1)[0].trim().split(/\s+/).map(Number);
    out = ('.'.repeat(w) + '\n').repeat(h);
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), out);
}
