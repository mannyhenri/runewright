# Runewright

The spell engine of Runewright, a browser fantasy game drawn as vector graphics, written in
TypeScript.

Players compose spells from runes. Each rune moves energy between four forms (heat, pressure,
motion, mana) on smooth fields of fire, water, wind and earth laid over a top-down world, with
living things reacting to them. All arithmetic is fixed-point, so an exact ledger shows that
energy is never created or lost. The same seed and the same spells always give the same world
state. No AI is used anywhere.

This project is the spell engine only. The generated history and the quest solver are not part
of it; they come later and will be built on this engine.

## What success means

- A million randomly composed spells run with zero ledger drift, no crash and no impossible
  state.
- Replaying a recorded spell sequence gives identical state hashes.
- The engine holds 60 frames per second in its busiest scene.

## The rules the engine is built under

- **One step at a time, tests first.** A step is done only when its tests and all earlier tests
  pass. No test is ever weakened or skipped to make it pass.
- **No AI or machine learning.** Living things follow fixed rules.
- **No floating point in the simulation.** Every simulation number is a fixed-point integer. A
  lint rule fails the build if a floating-point operation appears in a simulation package.
  Floating point is allowed only in drawing.
- **Energy is never created or destroyed.** Every change to any field is a ledger transfer from
  one account to another. Rounding never loses anything: remainders are carried, not dropped.
  The ledger is checked after every step in tests.
- **Deterministic.** The same seed and the same spells give the same world state, bit for bit,
  on any machine, in any browser, with any number of workers.
- **No impossible states.** No negative amount of energy or matter, no overflow, no value
  outside its stated range. A spell that asks for more than is there takes only what is there.
- **Everything is drawn by code as vector shapes.** No image files, no font files, no sound.
- **Every failure found by random testing is kept.** It is reduced to the smallest case that
  shows it and becomes a permanent test. Only measured numbers are reported.
- **No internet.** Only packages from the package mirror; anything missing is written here.

The full wording is in [`CLAUDE.md`](CLAUDE.md).

## The plan: 37 steps in four sessions

| Session | Steps | What it builds |
|---|---|---|
| 1 | 1 to 11 | The fixed-point field engine and energy ledger: numbers, the world grid, the ledger, heat, pressure and motion, the four elements together, mana, living things, the world step and state hash, and a long conservation run. |
| 2 | 12 to 20 | The rune grammar and its transfer rules: the grammar, the spell checker, the meaning of every rune as ledger transfers, casting, about 40 runes, spells meeting spells and living things, and the list of invariants. |
| 3 | 21 to 26 | The fuzzer and replay hashing: recording and replay, the random spell generator, shrinking failures, hostile input, the million-spell campaign, and identical hashes on replay. |
| 4 | 27 to 37 | The vector renderer and performance work: the style guide, drawing the fields, the rune canvas and the sandbox screens, and holding 60 frames per second. |

[`PROGRESS.md`](PROGRESS.md) lists every step, which are done, and the numbers measured for each.

## Where it stands

Steps 0 to 3 are done, plus the interface shell built ahead of order.

- **Interface shell.** The eleven screens in `designs/` are built as code-drawn SVG on a 2000 by
  1131 stage, on mock data. Every number they show is a placeholder until the engine step that
  produces it is done. `tests/screens.spec.ts` compares each built screen with its design image.
- **Step 1, fixed-point numbers** (`packages/fixed`). Numbers are 32-bit integers scaled by
  2^16. Multiplication and division return the result and the remainder, overflow is always
  detected and never wraps, and there is a seeded random generator. Each of the 31 operations
  matches a big-integer reference on 10,000,000 random inputs, and Node and the test browser
  agree.
- **Step 2, fields** (`packages/fields`). The world is 1,024 by 1,024 cells in 256 chunks of 64
  by 64. Each cell holds nine whole numbers: fire, water, wind, earth, heat, pressure, motion,
  direction and mana. A seeded generator lays out the world from a seed and eight knobs; the
  same seed gives the identical world in any chunk order, in Node and in the test browser.
- **Step 3, the energy ledger** (`packages/ledger`). Energy changes only by a transfer naming a
  rule, a source account, a destination account and an amount. A transfer never takes more than
  the source holds. Splits use one fixed rule that carries the remainder, so the parts always
  sum to the whole. Latent energy held in matter is counted under heat. In test mode every
  transfer is logged, and a failed check names the account that is off and the rule that
  touched it. 100,000,000 random transfers and splits match a reference model with the total
  never changing; 75 of 75 planted leaks were located.

Not built yet: the physics of heat, flow, the elements, mana and living things (steps 4 to 8),
the combined world step (step 9), and everything in sessions 2 to 4. The stand-in used to
measure the cost of ledger checking must be replaced by the real step in step 9.

## Layout

```
packages/     twelve packages
  fixed fields ledger elements life runes spells fuzz replay    simulation (integers only)
  render canvas sandbox                                          drawing
designs/      the approved reference images (the app never loads them)
tests/        every test; tests/lib holds reference models and kept failures
tools/        the float lint rule
PROGRESS.md   the 37 steps and what is done
CLAUDE.md     the rules, reread at the start of every sitting
```

Which kind a package is is stated in its `package.json` under `runewright.kind`.
`packages/sandbox/src/screens/manifest.ts` is the screen registry: one entry per file in
`designs/`.

## Running it

```
npm install
npm run dev                  # the sandbox at http://localhost:5317, screens at /#/<screen-id>
npm test                     # every test
npm run lint                 # the float lint rule
npm run build                # lint, then build
npm run shot -- <screen-id>  # screenshot one screen and print its similarity to the design
```

The full test run includes the 100,000,000-operation ledger run and takes a little over a
minute on the machine it was measured on.

## Picking the work up again

At the start of a sitting: read `CLAUDE.md` and `PROGRESS.md`, run all the tests, and find the
next unchecked step. After each step the project is committed and saved as a bundle with
`git bundle create handoff/runewright-latest.bundle --all`, so it can be cloned from that one
file.

## License

MIT. See [`LICENSE`](LICENSE).
