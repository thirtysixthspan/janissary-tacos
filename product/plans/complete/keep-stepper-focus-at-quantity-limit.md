# Keep focus on a usable stepper button at a quantity limit
**Complexity: 2/10** — ~6 added production lines in 1 file, 4 requirements and 4 scenarios (p=4.03)

## Goal

When a keyboard user steps a quantity to a limit, the button they just pressed becomes disabled and focus drops to the body, forcing them to tab back from the top of the page to continue ordering. Move focus to the other, still-enabled button of the same stepper in that case, so the user stays on a usable control for the same item. The recorded backlog entry is: “Reaching a quantity limit with the keyboard disables the focused stepper button and drops focus to the body instead of leaving it on a usable control.”

## Requirements

1. Decreasing a quantity from 1 to 0 disables the decrease button, keeps the count at 0 and its saved selection removed, and leaves focus on the increase button of the same stepper.
2. Increasing a quantity from 9 to 10 disables the increase button, keeps the count at 10 and its saved selection, and leaves focus on the decrease button of the same stepper.
3. A step that does not reach a limit does not move focus: the activated button keeps focus exactly as before.
4. The disabled-at-limit state itself is unchanged: decrease stays disabled at zero, increase stays disabled at ten, and the count stays visible at both limits.

## Design decisions

- After a successful save and stepper update in `changeStepperQuantity` in `src/cart-controls.ts`, when the activated button is now disabled, focus the sibling button of the same stepper if that sibling is enabled. At zero the sibling is increase; at ten it is decrease.
- Keep the focus move in the activation path only, not in `updateQuantityStepper`, so restoring saved quantities on load never moves focus.
- Keep the failed-save path first: a rejected save still disables every stepper and focuses the unavailable message, and never reaches the sibling-focus move.
- Update the Quantities section of `product/specs/taco-menu.md` to state the focus disposition at a limit, because that section already prescribes the disabled-at-limit state. No `help/` tree exists in this project and no help page describes a changed command, flag or key binding, so no help update is needed.

## Preserved behavior

1. Saving immediately, removing the saved selection at zero and stopping at both limits must continue exactly as pinned. The regression that must never occur is a limit step changing the count, the stored record or the disabled flags. Representative test: “requirements 2 and 3: saves immediately, removes at zero and stops at both limits” in `src/cart.test.ts`.
2. Restoring saved quantities on load shows increase disabled at a restored ten and decrease disabled at zero without moving focus. The regression that must never occur is load-time focus movement. Representative test: “requirement 4: restores valid saved quantities and shows rejected entries as zero” in `src/cart.test.ts`.
3. On a failed save every stepper is disabled, the count keeps its last saved value, and focus moves to the single call-ahead message. The regression that must never occur is the sibling-focus move overriding the failure message focus. Representative test: “requirement 6: keeps the last saved quantity and focuses the message on a write failure” in `src/cart.test.ts`.
4. On a load failure focus is not moved to the unavailable message. Representative test: “requirement 6: disables every stepper and shows the call-ahead message on a load failure” in `src/cart.test.ts`.

## Assumptions

1. `src/cart-controls.ts:24` `stepper.decrease.disabled = quantity === 0` and `src/cart-controls.ts:25` `stepper.increase.disabled = quantity === 10` set the disabled state in `updateQuantityStepper` at `src/cart-controls.ts:22`.
2. `src/cart-controls.ts:69` `changeStepperQuantity` saves at `src/cart-controls.ts:80`, fails through `failQuantityControls` at `src/cart-controls.ts:81`, and otherwise updates the stepper at `src/cart-controls.ts:84`, with no focus movement anywhere in that success path.
3. `src/main.ts:11` renders the decrease button, `src/main.ts:12` the polite atomic count, and `src/main.ts:13` the increase button, so each stepper’s two buttons are siblings in one `.quantity-control` wrapper and exactly one is enabled at each limit.
4. `src/cart-controls.ts:65` `message.focus()` in `failQuantityControls` at `src/cart-controls.ts:57` is the existing precedent for moving focus when the activated control becomes disabled.
5. `src/cart.test.ts:656` asserts decrease disabled at zero and `src/cart.test.ts:667` asserts increase disabled at ten, while `document.activeElement` is asserted only for the unavailable message at `src/cart.test.ts:729` and `src/cart.test.ts:757`, so no case checks focus after reaching a limit.
6. `product/specs/taco-menu.md:27` Quantities prescribes “decrease is disabled at zero and increase is disabled at ten” and says nothing about focus, so the disabled state is settled and only the focus disposition is missing.

## Existing functionality

1. Reuse `failQuantityControls` at `src/cart-controls.ts:57`, whose conditional `message.focus()` at `src/cart-controls.ts:65` shows how this module moves focus when controls become disabled; the new move reuses the same native-button focus mechanism on the sibling button instead.
2. Reuse the sibling pair rendered by `quantityControl` at `src/main.ts:11` and `src/main.ts:13`, reachable from the `QuantityStepper` fields at `src/cart-controls.ts:3`: `decrease` and `increase` already belong to one stepper object.
3. Reuse the page test helpers `decreaseFor` at `src/cart.test.ts:578` and `increaseFor` at `src/cart.test.ts:582`, and focus a button with the native `focus()` before activating it, mirroring how `document.activeElement` is asserted for the unavailable message.

## Implementation steps

1. In `src/cart-controls.ts`, in `changeStepperQuantity` after the successful `updateQuantityStepper` call, focus the sibling stepper button when the activated button is disabled and the sibling is enabled, leaving the failed-save return above it unchanged. Build and check with `$janissary/scripts/run.mjs check-diff`.
2. In `product/specs/taco-menu.md`, extend the Quantities section with one sentence stating that reaching a limit leaves focus on the other button of the same control. Build and check with `$janissary/scripts/run.mjs check-diff`.

## UI design

1. Focus at a limit: decreasing to zero moves focus from the now-disabled decrease button to the increase button of the same item; increasing to ten moves focus from the now-disabled increase button to the decrease button. The receiving button is the ordinary native button with its existing focus-visible styling, so no new surface, styling or tabindex is added.
2. Disabled and failed states are unchanged: at a limit the pressed button shows the existing disabled styling, and on a failed save focus still goes to the call-ahead message rather than to a sibling.

## Tests

- Requirement 1 — in `src/cart.test.ts`, extend or add a page case that focuses decrease, steps Al Pastor from 1 to 0, and asserts count `0`, the stored record without the item, decrease disabled, increase enabled, and `document.activeElement` is that item’s increase button. This fails on the current code, which leaves `document.activeElement` on the body.
- Requirement 2 — in `src/cart.test.ts`, focus increase, step Horchata to 10, and assert count `10`, stored `{ horchata: 10 }`, increase disabled, decrease enabled, and `document.activeElement` is that item’s decrease button.
- Requirement 3 — in the same page case, assert a non-limit step keeps `document.activeElement` on the activated button.
- Preserved behavior — the existing limits, restore and both requirement 6 tests named above must keep passing unchanged, including focus on the unavailable message after a write failure.

## Out of scope

The other recorded pull-request backlog entries (the hardcoded maximum quantity and the cart core/controls import coupling), any change to the 0–10 limits, the disabled styling, the failure message, restore-on-load behavior, and the later checkout dialog work.

## Verification

Run `$janissary/scripts/run.mjs check-diff` after the implementation and again after the tests (`npm run check` is never run). Concrete manual check through the new test case itself: focus Decrease for an item at quantity 1 and activate it — the count shows 0, decrease is disabled, and focus is on Increase for the same item; focus Increase and step to 10 — the count shows 10, increase is disabled, and focus is on Decrease. Focus falling to the body at either limit, or a sibling move on a failed save, shows the fix is incomplete.
