# Nonogram Solver — strengthened entry (NOT submitted)

Bounty: **"Build the best nonogram solver, 2 December 2026"** (make.fun,
nonogram-solver-01, run 20261202). $150 pool, top 50 paid, deadline
**2026-12-04 12:00 UTC (20:00 Beijing)**. Score: 1,000 points per solved
instance × 10 instances (max 1,000,000); reward requires scoring strictly
above the house baseline.

Status: **ready to submit, but NOT submitted** (per instructions — no
submission, no make.fun access from this task). Graded locally with the
official kit's own harness: **600,000 / 1,000,000 on the practice set,
3× the house baseline's 200,000**, using 21% of the 60-second wall.

## Official format (confirmed from the kit, no longer assumptions)

- Program runs as `node /bot/main.ts` on Node 22 (native type stripping;
  erasable syntax only). Instances under `/input/<id>/` (env overrides
  `MAKEFUN_INPUT_DIR` / `MAKEFUN_OUTPUT_DIR`, defaults `/input`, `/output`);
  the program creates `/output/<id>/` itself and writes `solution.txt`.
- `puzzle.txt`: line 1 is `"<width> <height>"`; then HEIGHT row-clue lines
  (top to bottom), then WIDTH column-clue lines (left to right); block
  lengths separated by a single space; an empty clue is written as `0`;
  trailing newline.
- `solution.txt`: height lines of exactly width chars (`#` filled, `.`
  empty), ≤ 8,192 bytes. **Any** clue-satisfying grid scores — no unique
  picture to match.
- One shared 60-second wall for all 10 instances; the program is executed
  twice and the outputs must be byte-identical; the program must not use
  wall clock / environment as a source of variation (budget by work).
- Instance tiers: 2 at side 15–25 (density .58–.66), 2 at 20–30, 2 at
  40–50, 4 at 60–70 (width/height drawn independently). Puzzles are kept
  only if pure line-solving cannot finish them.
- Repo cap 1 MiB total. This repo: 65,106 bytes over 11 files.

## Final entry layout

| File | What it is |
|---|---|
| `main.ts` | **The entry.** Plain JavaScript in a `.ts` file (zero TS-only syntax, runs under Node 22 type stripping, no build step). Loops the instance dirs, solves, writes `solution.txt`. |
| `nonogram.mjs` | Vendored from the kit's house baseline (`baselines/line-guess/`): exact line solving, probing, DFS search. Apache-2.0/MIT — see `LICENSE` / `NOTICE`. |
| `puzzle.mjs` | Vendored from the same baseline: official `puzzle.txt` parsing and `solution.txt` formatting. |
| `LICENSE`, `NOTICE` | License/attribution for the vendored baseline code. |
| `main.js` | An independent solver written for this entry (per-line automaton DP projection + DFS). Kept as an alternative/benchmark subject; **not** wired into `main.ts` (it is slower than the shipped engine on the mid tier and also stalls on the big tier). |
| `solver.js` | The original draft solver (candidate enumeration). Untouched; still the independent `verify()` used by all tests. |
| `tests/run_tests.js` | Original correctness suite for `solver.js` — **14/14 pass**. |
| `tests/run_entry_test.js` | Entry-shape test: official-format inputs → `node main.ts` → `verify()`. **3/3 pass.** |
| `tests/run_bench_entry.js` | Benchmark of the shipped entry on self-generated hard puzzles (below). |
| `tests/run_bench.js` | Benchmark of the alternate DP solver (`main.js`) on the same generated set; does not finish the set (below). |
| `examples/heart.json` | Sample input for the original draft's CLI demo. |

## How the shipped entry works

`main.ts` runs the kit baseline's own `search()` — depth-first search over
exact line-solve propagation — with **probing enabled at every node**
(singleton consistency: tentatively set each unknown cell both ways,
propagate, and keep whatever both trials agree on / refute). Probing is
the decisive upgrade over the house baseline (which only line-solves plus
up to 100 shallow, non-nested guesses): on practice instance i005 the
baseline's approach never finishes, while probing search solves it in
~1.6 s (76k work units, unknowns 1,874 → 26 after one root probe).

Determinism: search order is a pure function of the puzzle, and each
instance's budget is counted in **line-solve work units, never wall
clock**, so the grader's two executions are byte-identical (grade-local's
L1 regrade confirms: "reproduced byte for byte").

Per-instance work budgets (measured probing rate ≈ 26k work/s):

| Tier | Budget | Practice evidence |
|---|---|---|
| side ≤ 30 | 60,000 | finishes in ~1k work |
| side ≤ 50 | 160,000 | hardest practice instance needs ~76k |
| side > 50 | 60,000 | best effort (see honest status below) |

Worst-case total ≈ 680k work ≈ 26 s; measured grade-local executions were
12.4 s / 12.2 s of the 60 s wall. An instance that exhausts its budget is
answered with its line-solve partial grid (unknowns written `.`) —
format-valid, exactly like the baseline's unsolved answers — so one hard
instance can never void the run.

## Results (2026-12-03, this VM, Node v24.22.1; grader uses Node 22)

### Official grade-local (kit harness, practice set) — the headline numbers

```
$ node cli/makefun.mjs grade-local --kit . --bot <this repo> --driver process
status    finished
time      execution 1 12.4 s, execution 2 12.2 s of the 60 s wall (21%)
scores    score 600000  (i001–i006: full marks; i007–i010: 0)
size      65106 bytes over 11 files
L1 regrade  reproduced byte for byte

House baseline, same command:  score 200000  (only i001, i003 solved), 3.1 s
```

### Practice set, per instance (search + probing)

| Instance | Size | Density | Result |
|---|---|---|---|
| i001 | 22×17 | .588 | solved (~11 ms class) |
| i002 | 23×20 | .596 | solved |
| i003 | 30×24 | .583 | solved |
| i004 | 26×21 | .579 | solved |
| i005 | 44×43 | .510 | solved, ~1.6 s (needs probing; plain search > 25 s) |
| i006 | 49×40 | .547 | solved, ~0.2–0.5 s |
| i007 | 61×66 | .514 | **not solved** (> 1,000,000 work units, probing on) |
| i008 | 60×67 | .512 | **not solved** |
| i009 | 65×69 | .510 | **not solved** |
| i010 | 65×68 | .506 | **not solved** |

### Self-generated benchmark (shipped entry, `tests/run_bench_entry.js`)

Random grids at 45–55% fill, clues derived, only puzzles where propagation
alone stalls are kept; the entry runs over the 10-puzzle set in one
process, exactly as graded. **Solved 5/10, total 16.2 s** (small tier 4/4,
mid tier 1/2, big tier 0/4; the rest answered with valid partial grids).
Note this generated set is *harder* than the real distribution: uniform
45–55% fill everywhere, while the real small tiers are denser (.58–.66).

The alternate DP solver (`main.js`, `tests/run_bench.js`) on the same
generated set: solves #1 20×25 in 0.83 s, #2 25×15 in 0.25 s, #3 30×20 in
4 ms, #4 25×30 in 8.0 s — then stalls in the mid tier and never reaches
the big tier. On the practice set it solves i001–i004 in ~11–21 ms and
i006 in 5.25 s, but times out (> 30 s) on i005 and the whole big tier.

### Correctness

- `node tests/run_tests.js` — **14/14 pass** (original suite, untouched).
- `node tests/run_entry_test.js` — **3/3 pass** (official format in,
  verified solutions out, run through the real `main.ts`).
- Every solved grid in every benchmark above was checked with the
  independent `verify()` from `solver.js`; grade-local additionally
  re-verified with the kit's own checker and re-ran the entry twice.

## Honest status: the 60–70 tier is NOT solved

This is the bottleneck, stated plainly. The big-tier practice instances
sit at density ≈ 0.51 with ~15–17 cells of slack per line — the hardest
regime for random nonograms (phase transition). Measured on i007:

- Line solving alone settles **2 of 4,026 cells** (propagation is nearly
  powerless until much of the grid is already fixed).
- A full probing pass at the root settles **1 more cell** (40k work spent).
- DFS + probing exceeds **1,000,000 work units (~38 s)** without solving.
- The worst row of i009 has ~6×10¹¹ candidate placements, so candidate
  enumeration is out of the question.

Techniques implemented and measured against this tier during the
strengthening work, all insufficient: automaton-DP projection DFS with
two different branch heuristics (fewest-placements line;
most-constrained cell by row×column placement counts); randomized-restart
DFS (made the mid tier worse); row-by-row constructive search with
per-column automaton state sets and distance pruning; two deterministic
local searches over row placements (WalkSAT-style run-shift moves with a
run-alignment cost — cost plateaus around ~866 and stops descending).
What plausibly cracks this tier — a SAT/CDCL encoding with a hand-rolled
solver, or a substantially better-tuned stochastic local search — was
out of scope for this pass. The shipped entry therefore banks the 6
solvable instances (600k = 3× baseline) with a large time safety margin,
and takes the big tier as best-effort within a capped budget.

Residual risks for the scored set (a fresh draw of the same tiers): a
mid-tier instance harder than practice i005 could exceed its 160k budget
and drop to a partial grid; a big-tier instance easier than the practice
ones could conversely solve inside its 60k budget. The server sandbox
may also run slower than this VM — mitigated by using only ~21% of the
wall locally.

## Before submitting (parent task)

- [ ] `makefun check` / submission flow per the kit README (incl. the
      transcript gate the grader mentions — nonogram's transcript is
      optional per the competition config, but confirm at submission).
- [ ] No further code changes needed for format: the kit's own harness
      has already graded this exact repo at 600,000 on the practice set.
