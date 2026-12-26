# Pin the quantity maximum in cart tests with spec literals
**Complexity: 1/10** — test-only change, 0 production lines or files, 4 requirements and 4 scenarios (p=3.31)

## Goal

The cart tests for the quantity maximum import `maxQuantity` from the code under test, so changing that maximum passes every one of them. Four tests seed quantities and expectations with the imported `maxQuantity`, `maxQuantity + 1` and `String(maxQuantity)` instead of the literal limits the spec promises, so changing the maximum to 9 or 11 moves the stored boundary inputs, expected quantities, click-loop count and disabled expectations together and the suite stays green although the limit is no longer 10. Pinning the tests to the literal 10 and 11 from the spec makes a wrong maximum fail, as the recorded backlog entry requires: “Tests for the quantity maximum import maxQuantity from the code under test, so changing that maximum passes every one of them.”

## Requirements

1. The load boundary test keeps an entry at quantity 10, skips an entry at quantity 11 individually, and expects exactly `{ 'a-item': 1, 'b-item': 10 }`, expressed with literals rather than the imported maximum.
2. The wholesale save-rejection test rejects a candidate at quantity 11, alone and after a valid entry, without writing storage, changing quantities or marking the cart unavailable, expressed with the literal 11.
3. The page step-to-limit test steps Horchata ten times, shows count `10`, stores `{ horchata: 10 }`, disables increase at ten, keeps decrease enabled with focus on decrease, and an extra increase click changes neither count nor stored record, expressed with literals.
4. The restore test seeds `el-suplex` at 10 and `birria` at 11, shows `el-suplex` at `10` with increase disabled, and shows the above-maximum `birria` entry at `0`, expressed with literals.

## Design decisions

- Replace every `maxQuantity`-derived seed, expectation, loop bound and displayed count in the four named tests in `src/cart.test.ts` with the spec literals 10, 11 and `'10'`, and remove `maxQuantity` from the test file's import from `./cart.js`, leaving the `createCart` import unchanged. The expected values then come from the Quantities spec, not from the code under test.
- Make no production change in `src/cart.ts` or `src/cart-controls.ts`: the core export and the controls' import of it remain the single production definition of the maximum, and the tests now pin that definition's value to 10.
- Leave `product/specs/taco-menu.md` unchanged: the Quantities section already states quantities run from 0 to 10 with increase disabled at ten. No help page describes a changed command, flag or key binding, and there is no `help/` tree in this project, so no help update is needed.

## Preserved behavior

1. Stepping to zero removes the saved selection, disables decrease, keeps the count visible at `0` and moves focus to increase for the same item. The regression that must never occur is a limit-literal change disturbing the zero end. Representative test: “requirements 2 and 3: saves immediately, removes at zero and stops at both limits” in `src/cart.test.ts`.
2. Loading keeps a quantity-1 entry and skips unknown, zero-on-load, negative, fractional and non-numeric entries individually without marking the cart unavailable. The regression that must never occur is an invalid entry being kept or a valid entry being dropped. Representative test: “keeps valid entries including boundaries and skips each invalid entry individually” in `src/cart.test.ts`.
3. Saving rejects unknown, fractional, negative, non-numeric, null and non-record candidates whole without writing or changing quantities. The regression that must never occur is a valid entry before an invalid one being saved. Representative test: “rejects an invalid candidate wholesale without writing or changing quantities” in `src/cart.test.ts`.
4. Restoring saved quantities shows other valid entries at their saved counts and unknown or invalid entries at zero, with increase disabled only at ten. The regression that must never occur is a rejected entry being shown above zero or a restored ten leaving increase enabled. Representative test: “requirement 4: restores valid saved quantities and shows rejected entries as zero” in `src/cart.test.ts`.

## Assumptions

1. `src/cart.ts:35` `export const maxQuantity = 10` is the production maximum, and `src/cart.ts:57` `value <= maxQuantity` in `isValidQuantity` uses it for both load and save validation.
2. `src/cart-controls.ts:1` `import { maxQuantity, type Cart } from './cart.js'` uses that same constant at `src/cart-controls.ts:25` `quantity === maxQuantity` in `updateQuantityStepper` and at `src/cart-controls.ts:77` `quantity > maxQuantity` in `changeStepperQuantity`, so production sharing is unchanged by this fix.
3. `src/cart.test.ts:2` `import { createCart, maxQuantity } from './cart.js'` is the only test import of the maximum, used at `src/cart.test.ts:112`, `src/cart.test.ts:117` and `src/cart.test.ts:133` for load, at `src/cart.test.ts:168` and `src/cart.test.ts:172` for save rejection, at `src/cart.test.ts:667` for the step loop, `src/cart.test.ts:670` and `src/cart.test.ts:677` as `String(maxQuantity)`, `src/cart.test.ts:671` and `src/cart.test.ts:678` as the stored expectation, and at `src/cart.test.ts:683`, `src/cart.test.ts:689` and `src/cart.test.ts:695` for restore.
4. `product/specs/taco-menu.md:27` Quantities states “Quantities run from 0 to 10” and “increase is disabled at ten”, so the literal boundary the tests must pin is 10, with 11 above it.

## Existing functionality

1. Reuse `isValidQuantity` at `src/cart.ts:52`, whose `value <= maxQuantity` check already is the core limit both load and save share; only the tests' expectations change.
2. Reuse the page helpers `increaseFor`, `decreaseFor`, `quantityFor` and `storedQuantities` in `src/cart.test.ts` to step a control to the limit and assert its displayed count, stored record, disabled flags and focus, with only the loop bound and expected literals changed.
3. Reuse `createFakeStorage` at `src/cart.test.ts:12` for the load and save cases, whose stored-record seeds take the literal 10 and 11 in place of the imported maximum and one above it.

## Implementation steps

1. In `src/cart.test.ts`, replace the imported maximum in the load boundary test and the wholesale save-rejection test with the literals 10 and 11, leaving the import and every other seed, candidate and assertion unchanged for this checkpoint. Build and check with `$janissary/scripts/run.mjs check-diff`.
2. In `src/cart.test.ts`, replace the imported maximum in the page step-to-limit test and the restore test with the literals 10, 11 and `'10'`, then remove `maxQuantity` from the import from `./cart.js`, leaving the step, focus, disabled-state and stored-record assertions otherwise unchanged. Build and check with `$janissary/scripts/run.mjs check-diff`.
3. Confirm no production, spec or help change is needed: `src/cart.ts` still exports `maxQuantity` at 10, `src/cart-controls.ts` still imports it, and `product/specs/taco-menu.md` Quantities already states the 0-to-10 range, and confirm `maxQuantity` no longer appears in `src/cart.test.ts`. Build and check with `$janissary/scripts/run.mjs check-diff`.

## Tests

- Requirement 1 — “keeps valid entries including boundaries and skips each invalid entry individually” in `src/cart.test.ts` seeds `b-item` at literal 10 and `f-item` at literal 11 and expects `{ 'a-item': 1, 'b-item': 10 }`; with the maximum changed to 9 or 11 in the code under test this case now fails instead of moving both sides together.
- Requirement 2 — “rejects an invalid candidate wholesale without writing or changing quantities” seeds literal 11 alone and after a valid `b-item`, asserting no write, no quantity change and unavailable false.
- Requirement 3 — “requirements 2 and 3: saves immediately, removes at zero and stops at both limits” loops ten literal increase clicks on Horchata and asserts `'10'`, `{ horchata: 10 }`, increase disabled, decrease enabled and focus on decrease, then one extra click keeping both at 10.
- Requirement 4 — “requirement 4: restores valid saved quantities and shows rejected entries as zero” seeds `el-suplex` at literal 10 and `birria` at literal 11 and asserts `'10'` with increase disabled for the former and `'0'` for the latter.
- Preserved behavior — the zero-limit steps, the other invalid load entries, the other invalid save candidates and the other restored entries named above must keep passing unchanged.

## Out of scope

Any change to the production maximum's value or sharing between `src/cart.ts` and `src/cart-controls.ts`, any other test in `src/cart.test.ts`, any spec or help wording, the zero limit, disabled styling, focus behaviour, failure handling and restore behaviour beyond pinning their boundary literals, and the ready checkout-dialog subplan's later work.

## Verification

Run `$janissary/scripts/run.mjs check-diff` after each implementation step and after the tests (`npm run check` is never run). Concrete manual check through the four named tests themselves: with literal expectations, temporarily changing the production maximum in `src/cart.ts` to 11 makes the load, save-rejection, step-to-limit and restore cases fail, and changing it to 9 makes the load, step-to-limit and restore cases fail while the save case still rejects 11; restoring it to 10 makes `$janissary/scripts/run.mjs check-diff` green again with only `src/cart.test.ts`, this plan and the drained pull-request backlog changed; a temporary maximum passing the suite shows the fix is incomplete.
