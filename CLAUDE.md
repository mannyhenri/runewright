# Runewright

The spell engine of Runewright, a browser fantasy game drawn as vector graphics, in TypeScript.
Players compose spells from runes. Each rune moves energy between four forms (heat, pressure,
motion, mana) on smooth fields of fire, water, wind and earth laid over a top-down world, with
living things reacting to them.

Scope: this project is the spell engine only. The generated history and the quest solver are
NOT part of it; they come later and will be built on this engine.

## Rules

- One step at a time. Write the tests first. A step is done only when its tests and all earlier
  tests pass. Never weaken or skip a test to make it pass.
- No AI or machine learning anywhere. Living things follow fixed rules.
- No floating-point arithmetic anywhere in the simulation. All simulation numbers are fixed-point
  integers. A lint rule fails the build if a floating-point operation appears in a simulation
  package. Floating point is allowed only in drawing.
- Energy is never created or destroyed. Every change to any field is a ledger transfer from one
  account to another. Rounding never loses anything: remainders are carried, not dropped. The
  ledger is checked after every step in tests.
- The simulation is deterministic. The same seed and the same spells always give the same world
  state, bit for bit, on any machine, in any browser, with any number of workers.
- No impossible states: no negative amount of energy or matter, no overflow, no value outside its
  stated range. A spell that asks for more than is there takes only what is there.
- Everything is drawn by code as vector shapes. No image files, no font files. There is no sound.
- Every failure found by random testing is reduced to the smallest case that shows it and kept as
  a permanent test. Report only numbers that were measured.
- No internet; use only packages the package mirror has. If a package is missing, write the part
  yourself.
- After each step: update PROGRESS.md, commit, run
  `git bundle create handoff/runewright-latest.bundle --all`, and reply with the test results plus
  a 3-line plain-English summary.
- If stuck after three attempts, stop and explain the problem simply.

## Layout

- `packages/` holds twelve packages. `fixed`, `fields`, `ledger`, `elements`, `life`, `runes`,
  `spells`, `fuzz` and `replay` are simulation packages. `render`, `canvas` and `sandbox` are
  drawing packages (see `runewright.kind` in each `package.json`).
- `designs/` holds the approved reference images. They are references only: the app never loads
  them. `tests/screens.spec.ts` compares each built screen against its image.
- `packages/sandbox/src/screens/manifest.ts` is the screen registry: one entry per file in
  `designs/`. Add a design, add an entry.
- `PROGRESS.md` lists steps 0 to 37 and what is done.

## Commands

- `npm run dev` starts the sandbox at http://localhost:5317 (screens are at `/#/<screen-id>`).
- `npm test` runs every test.
- `npm run shot -- <screen-id>` screenshots one screen and prints its similarity to the design.

## The interface shell

The eleven screens in `designs/` were built as a shell on mock data before the engine existed
(ahead of steps 27 to 31). Every number they show is a placeholder from the design until the
engine step that produces it is done. Screens are SVG markup on a 2000 by 1131 stage, built from
the kit in `packages/render/src/ui`.
