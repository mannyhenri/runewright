# Progress

Legend: `[x]` done, `[ ]` not started, `(You)` a step done by the human.

## Design base (built ahead of order)

- [x] Interface shell: the eleven screens in `designs/` built as code-drawn SVG on mock data.
      This is pre-work for steps 27 to 31; those steps still have to wire it to the engine.

## Session 1: the fixed-point field engine and energy ledger

- [x] Step 0. Set up the project
- [x] Step 1. Fixed-point numbers
  - Numbers are 32-bit integers scaled by 2^16 (`packages/fixed`). 31 operations, each checked
    against a big-integer reference on 10,000,000 random inputs; Node and the test browser agree
    on 1,000,000 inputs per operation. Measured: sin and cos largest error 0.5181 of a unit.
  - `npm run lint` (`tools/float-lint.ts`) fails the build on floating point in the nine
    simulation packages. The one exception is three marked lines in `packages/fixed/src/exact.ts`.
  - Random testing found one fault, in the test reference (not the engine): kept in
    `tests/lib/fixed-regressions.ts`.
- [x] Step 2. Fields
  - The world is 1,024 by 1,024 cells in 256 chunks of 64 by 64 (`packages/fields`). Each cell
    holds nine whole numbers: fire, water, wind, earth, heat, pressure, motion, direction, mana.
    Where a chunk is stored never shows; the update order is chunks 0 to 255, cells 0 to 4,095.
  - 10,000,000 random reads, writes, neighbour lookups and between-cell samples match a plain
    reference grid. Random testing found no fault in this step.
  - The generator makes every cell from the seed, eight knobs (0 to 100 each) and the cell's own
    position. The same seed gives the identical world in any chunk order, in any storage
    arrangement, and in Node and the test browser.
  - Measured (full test run, best of 300): visiting every cell reading one field 1.09 ms, the
    four elements 2.90 ms, all nine values 7.75 ms. The first two are held under 4 ms by the
    test. Reading all nine values of every cell is NOT under 4 ms; the test holds it under 16.
  - Measured: generating one world takes 2.64 s on one core.
  - Rivers are drawn along the contours of a noise pattern; they do not yet run downhill. Real
    flow comes with the water rules in step 6.
- [x] Step 3. The energy ledger
  - Energy changes only by a transfer naming a rule, a source account, a destination account and
    an amount (`packages/ledger`). An account is one store of one cell. There are five stores:
    heat, latent, pressure, motion, mana. Latent (energy held in matter) is totalled under heat.
    The four others are the world grid's own values; the ledger keeps latent itself.
  - `transfer` moves what it can (never more than the source holds or the destination has room
    for); `transferExact` moves all or nothing; `split` divides by a fixed carry rule so the
    parts always sum to the whole.
  - 100,000,000 random transfers and splits in ten scenarios match a plain reference model after
    every operation, and the total never changed. Measured: 21,925,198 transfers reduced at the
    source, 1,419,134 reduced at the destination, 14,496,379 all-or-nothing transfers refused,
    16,793,676 splits cut down. Random testing found no fault in this step.
  - Test mode logs every transfer. Measured: 75 of 75 planted leaks located to the exact rule,
    cell, store and amount when checked after each rule. `audit()` also finds a change that
    skips the ledger but keeps the sums.
  - Measured cost of test mode (full test run): 17.2% on a stand-in step of 8,211,986 transfers
    (plain 201.3 ms, test mode 235.9 ms, of which the check is 8.3 ms). The real step does not
    exist yet, so this must be measured again in step 9.
  - Not yet on the books: matter (fire, water, wind, earth) comes in step 5 and living things in
    step 8. The log holds 33,554,432 transfers between clean checks and refuses more.
- [ ] Step 4. Heat
- [ ] Step 5. Pressure and motion
- [ ] Step 6. Fire, water, wind and earth together
- [ ] Step 7. Mana
- [ ] Step 8. Living things
- [ ] Step 9. The world step and the state hash
- [ ] Step 10. Check: the ledger holds
- [ ] Step 11. Watch the world (You)

## Session 2: the rune grammar and its transfer rules

- [ ] Step 12. The rune grammar
- [ ] Step 13. Checking a spell before it is cast
- [ ] Step 14. Transfer rules
- [ ] Step 15. Casting
- [ ] Step 16. The full rune set
- [ ] Step 17. Spells meeting spells
- [ ] Step 18. Spells and living things
- [ ] Step 19. No impossible states
- [ ] Step 20. Write some spells (You)

## Session 3: the fuzzer and replay hashing

- [ ] Step 21. Recording and replay
- [ ] Step 22. The spell fuzzer
- [ ] Step 23. Shrinking a failure
- [ ] Step 24. Malformed and hostile input
- [ ] Step 25. Check: a million spells
- [ ] Step 26. Check: identical hashes on replay

## Session 4: the vector renderer and performance work

- [ ] Step 27. The style guide
- [ ] Step 28. Drawing the fields
- [ ] Step 29. Runes, spells and living things
- [ ] Step 30. The rune canvas
- [ ] Step 31. The sandbox and the busiest scene
- [ ] Step 32. Check: sixty frames per second
- [ ] Step 33. Play in the sandbox (You)
- [ ] Step 34. An engine others can build on
- [ ] Step 35. Documentation
- [ ] Step 36. The full verification run
- [ ] Step 37. Release the engine
