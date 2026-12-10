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
- [ ] Step 2. Fields
- [ ] Step 3. The energy ledger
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
