# Share the cart core maximum quantity with the quantity controls
**Complexity: 2/10** — ~2 added production lines, 2 files, 4 requirements and 4 scenarios (p=4.02)

## Goal

The quantity steppers and the cart core must enforce one maximum quantity, defined once. Today the core validates quantities against its named limit while the controls disable and stop stepping at a separate literal, so changing only one side would let a step past the core limit reach a rejected save and be misreported as a cart failure, or disable stepping below the core limit. Sharing the core limit removes the duplicated literal without changing what a user sees. The recorded backlog entry is: “The quantity controls hardcode the maximum quantity instead of sharing the cart core's named limit.”

## Requirements

1. “The quantity controls hardcode the maximum quantity instead of sharing the cart core's named limit.” The increase button is disabled exactly when the displayed quantity equals the cart core's maximum, referenced from the core by name rather than by a literal in `src/cart-controls.ts`.
2. Stepping a quantity does not go past the cart core's maximum: the early return in the stepper change path compares against that same named core limit, so a step beyond it never reaches `save` and is never treated as a storage failure.
3. The core limit itself keeps its current value and meaning: loading and saving accept a quantity equal to the maximum and reject a quantity one above it, as they do today at 10 and 11.
4. The user-visible range is unchanged: quantities run from 0 to the maximum, the count stays visible at both limits, and focus at a limit stays on the other button of the same control.

## Design decisions

- Export the core's existing `maxQuantity` from `src/cart.ts` and import it in `src/cart-controls.ts`, replacing both control-side literals with the shared name. The core owns validation today, so the core remains the single owner of the value.
- Keep the value at 10 and every disabled, guard, focus and failure behavior exactly as it is. This is a sharing refactor, not a limit change, so no spec wording about the 0-to-maximum range needs to change.
- Tie the tests in `src/cart.test.ts` to the same exported name on both sides: core load and save cases use the maximum and one above it, and page cases step to and restore the maximum by that name, so a future change to the one definition moves both sides' expectations together.
- In `src/cart-controls.ts`, combine the new value import with the existing `Cart` type import from `./cart.js` in one import statement, keeping the `.js` extension the other relative imports in `src/` carry. The imported value is used only inside functions called after module initialization, and the separate recorded entry about the core/controls import coupling is left in the backlog unchanged by this fix.

## Preserved behavior

1. A step that reaches the maximum disables increase, keeps the count and saved selection at the maximum, and leaves focus on the decrease button of the same control. The regression that must never occur is focus dropping to the body or the count advancing past the maximum. Representative test: “requirements 2 and 3: saves immediately, removes at zero and stops at both limits” in `src/cart.test.ts`.
2. Saving immediately, removing the saved selection at zero and stopping at zero must continue exactly as pinned. The regression that must never occur is a shared-limit change altering the zero end. Representative test: “requirements 2 and 3: saves immediately, removes at zero and stops at both limits” in `src/cart.test.ts`.
3. Loading keeps entries at the maximum and skips an entry one above it individually, and saving rejects a candidate one above the maximum whole without writing or marking the cart unavailable. The regression that must never occur is an oversized quantity being accepted, or being treated as a storage failure. Representative tests: “keeps valid entries including boundaries and skips each invalid entry individually” and “rejects an invalid candidate wholesale without writing or changing quantities” in `src/cart.test.ts`.
4. Restoring a saved quantity at the maximum shows increase disabled without moving focus, and rejected saved entries show zero. The regression that must never occur is load-time focus movement or a restored above-maximum entry being shown. Representative test: “requirement 4: restores valid saved quantities and shows rejected entries as zero” in `src/cart.test.ts`.
5. On a failed save every stepper is disabled, the count keeps its last saved value, and focus moves to the single call-ahead message. The regression that must never occur is the limit guard swallowing a genuine storage failure or the sibling-focus move overriding the failure message. Representative test: “requirement 6: keeps the last saved quantity and focuses the message on a write failure” in `src/cart.test.ts`.

## Assumptions

1. `src/cart.ts:43` `export` is absent from `const maxQuantity = 10`, so the limit is module-private to the core today.
2. `src/cart.ts:65` `value <= maxQuantity` in `isValidQuantity` is the core validation used on both load and save.
3. `src/cart-controls.ts:25` `stepper.increase.disabled = quantity === 10` in `updateQuantityStepper` is the control-side disabled-at-limit literal.
4. `src/cart-controls.ts:77` `quantity > 10` in `changeStepperQuantity` is the control-side early-return literal, immediately before the `cart.save` call at `src/cart-controls.ts:80`.
5. `src/cart-controls.ts:1` `import type { Cart } from './cart.js'` is the only existing import from the core module in the controls.
6. `src/cart.test.ts:112` `'b-item': 10` and `src/cart.test.ts:117` `'f-item': 11` pin the core load boundary as literals, `src/cart.test.ts:168` `{ 'a-item': 11 }` pins the core save boundary as a literal, and `src/cart.test.ts:667` steps the page control ten times to a displayed `'10'` at line 670.
7. `product/specs/taco-menu.md:27` Quantities already states quantities run from 0 to 10 with increase disabled at ten, so the shared limit needs no spec change.

## Existing functionality

1. Reuse `isValidQuantity` at `src/cart.ts:60`, whose `value <= maxQuantity` check at line 65 already is the core limit both load and save share; only its visibility changes.
2. Reuse `updateQuantityStepper` at `src/cart-controls.ts:22` for the disabled state and the sibling-focus move in `changeStepperQuantity` at `src/cart-controls.ts:87`, which already keys off the disabled flags the shared limit will set.
3. Reuse the page helpers `increaseFor` at `src/cart.test.ts:582` and `decreaseFor` at `src/cart.test.ts:578` to step a control to the maximum and assert its disabled state and focus.

## Implementation steps

1. In `src/cart.ts`, export the existing `maxQuantity` constant, leaving its value and `isValidQuantity` unchanged. Build and check with `$janissary/scripts/run.mjs check-diff`.
2. In `src/cart-controls.ts`, import `maxQuantity` from `./cart.js` together with the existing `Cart` type, and replace the literal in `updateQuantityStepper` and the literal in the `changeStepperQuantity` early return with the shared name, leaving the zero checks, save, failure and focus paths unchanged. Build and check with `$janissary/scripts/run.mjs check-diff`.
3. In `src/cart.test.ts`, import `maxQuantity` from `./cart.js` and express the load boundary, the save-rejection boundary, the page step-to-limit loop and the restore-at-limit case in terms of it and one above it, leaving every other assertion and fixture unchanged. Build and check with `$janissary/scripts/run.mjs check-diff`.
4. No spec or help update: `product/specs/taco-menu.md` Quantities already states the 0-to-10 range this fix preserves, and no `help/` page describes a changed command, flag or key binding. Build and check with `$janissary/scripts/run.mjs check-diff`.

## Tests

- Requirement 1 — in `src/cart.test.ts`, the page case “requirements 2 and 3: saves immediately, removes at zero and stops at both limits” steps Horchata up to the imported maximum and asserts the displayed count, the stored record, increase disabled, decrease enabled and focus on decrease; before the fix this case hardcodes the steps and count as literals unrelated to the core name.
- Requirement 2 — the same page case clicks increase once more at the maximum and asserts the count and stored record stay at the maximum with no unavailable message, showing the guard stops the step before `save`.
- Requirement 3 — “keeps valid entries including boundaries” loads the maximum and one above it, and “rejects an invalid candidate wholesale” saves one above the maximum, both expressed through the imported name.
- Requirement 4 — “requirement 4: restores valid saved quantities and shows rejected entries as zero” restores the imported maximum and an above-maximum entry, asserting the restored control is disabled at the maximum and the rejected entry shows zero.
- Preserved behavior — the zero-limit steps, restore and both requirement 6 failure tests named above must keep passing unchanged, including focus on the unavailable message after a write failure.

## Out of scope

The other recorded pull-request backlog entry about the cart core and controls importing each other, any change to the maximum's value, the zero limit, the disabled styling, the failure message, restore-on-load behavior, and the later checkout dialog work.

## Verification

Run `$janissary/scripts/run.mjs check-diff` after the implementation, after the tests and after confirming no spec or help change is needed (`npm run check` is never run). Concrete manual check through the test cases themselves: step a control to the shared maximum — the count shows the maximum, increase is disabled, decrease is enabled and focus is on decrease, and one more increase click changes neither count nor stored record and shows no call-ahead message; a step past the maximum reaching `save`, or increase staying enabled at the maximum, shows the fix is incomplete.
