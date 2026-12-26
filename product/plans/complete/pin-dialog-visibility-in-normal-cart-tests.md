# Pin dialog visibility in the empty and stocked cart tests
**Complexity: 1/10** — 0 production lines or files, 3 requirements and 2 scenarios (p=2.96)

## Goal

The empty-cart and stocked-cart dialog tests in `src/cart.test.ts` never assert the hidden state of the `.cart-lines` container or the `.cart-dialog-unavailable` message in a normal available cart, so inverting either visibility assignment in `renderCartDialog` in `src/cart-dialog.ts` passes both tests. Pinning those hidden states in the two existing normal-open cases means a stocked dialog cannot hide its selection lines or show the unavailable message while its totals and Pay now look normal, and an empty dialog cannot show an empty lines container or the unavailable message, without the suite failing.

## Requirements

1. Opening an empty available cart hides the lines container and hides the dialog-unavailable message, alongside the existing empty message, zero totals, disabled Pay now and hidden Close.
2. Opening a stocked available cart shows the lines container and hides the dialog-unavailable message, alongside the existing line rows, totals, enabled Pay now and hidden empty message.
3. No production behavior changes: the existing empty, stocked, failed-Cancel and load-failure dialog assertions keep passing with their current expected values.

## Design decisions

- Add the hidden-state assertions to the two existing normal-open cases in `src/cart.test.ts` — “checkout requirement 4: opens an empty cart with zero totals and disabled Pay now” and “checkout requirements 1 to 3: lists selections in page order with labels, totals and icon count” — rather than adding new cases, because those are the cases that open the dialog on an available cart with zero and with selections and already assert the neighbouring hidden states.
- Assert the container and message through the same document queries the neighbouring assertions use, reading the `hidden` property of the `.cart-lines` and `.cart-dialog-unavailable` elements, so the expectations pin the user-visible state the spec literal values already pin elsewhere instead of deriving expectations from production constants.
- Leave `renderCartDialog` in `src/cart-dialog.ts` unchanged: it already sets `lines.hidden` from whether there are any lines and `dialogUnavailable.hidden` from `cart.unavailable` on every available open, and the failed-Cancel path still reveals the unavailable message and Close.
- Make no spec or help change: the Checkout spec in `product/specs/taco-menu.md` already states the dialog lists each selected item and that the unavailable message appears inside an open dialog only when the cart cannot be used, and there is no `help/` tree in this project.

## Preserved behavior

1. A failed Cancel keeps the dialog open, reveals the dialog-unavailable message and Close, disables the steppers, hides the cart icon, and dismisses focus to the single page message. The regression that must never occur is the normal-open hidden pin leaking into the failure path or the failure reveal changing. Representative test: “checkout requirements 8 and 9: a failed Cancel stays open on Close and Close dismisses to the page message” in `src/cart.test.ts`.
2. A stocked dialog lists the selections in page order with the Subtotal, Sample tax (8.25%) and Total labels and amounts, an enabled Pay now and the empty message hidden. The regression that must never occur is a line row, total, label or Pay now state changing. Representative test: “checkout requirements 1 to 3: lists selections in page order with labels, totals and icon count” in `src/cart.test.ts`.
3. An empty cart opens with “Your cart is empty.” visible, $0.00 amounts, an enabled Cancel, a disabled Pay now and Close hidden. The regression that must never occur is the empty presentation changing. Representative test: “checkout requirement 4: opens an empty cart with zero totals and disabled Pay now” in `src/cart.test.ts`.

## Assumptions

1. `src/cart-dialog.ts:87` `lines.hidden = summary.lines.length === 0` sets the lines container hidden state on every available open.
2. `src/cart-dialog.ts:93` `dialogUnavailable.hidden = !cart.unavailable` sets the dialog-unavailable message hidden state on every available open.
3. `src/cart.test.ts:859` asserts `dialogLines()` is `[]` for the empty cart and `src/cart.test.ts:897` asserts the stocked rows, with `dialogLines` at `src/cart.test.ts:616` querying `.cart-line` rows regardless of the container's hidden state.
4. `src/cart.test.ts` contains no `.cart-lines` assertion, and its only `.cart-dialog-unavailable` assertion is `hidden` false in the failed-Cancel case at `src/cart.test.ts:978`.
5. `product/specs/taco-menu.md` Checkout section already states the stocked listing and that inside an open dialog the unavailable message appears when the cart cannot be used, so the unchanged visible behavior needs no spec edit.

## Existing functionality

1. Reuse `renderCartDialog` at `src/cart-dialog.ts:69`, which rebuilds the line rows and sets the empty message, lines container, totals, Pay now, unavailable message and Close hidden states together on every available open; only the tests read two more of those states.
2. Reuse the page test helpers `loadPage` at `src/cart.test.ts:566`, `stubDialog` at `src/cart.test.ts:593`, `cartButton` at `src/cart.test.ts:608`, `cartDialog` at `src/cart.test.ts:612` and `dialogLines` at `src/cart.test.ts:616`, opening the dialog exactly as the two existing cases do.
3. Reuse the neighbouring hidden assertions — `empty.hidden` and the Close button's `hidden` in the empty case, and `empty.hidden` in the stocked case — as the style for reading `.cart-lines` and `.cart-dialog-unavailable` hidden states.

## Implementation steps

1. In `src/cart.test.ts`, extend the empty-cart dialog case to assert the `.cart-lines` container is hidden and the `.cart-dialog-unavailable` message is hidden after the dialog opens on the empty available cart, leaving every existing assertion unchanged. Build and check with `$janissary/scripts/run.mjs check-diff`.
2. In `src/cart.test.ts`, extend the stocked dialog case to assert the `.cart-lines` container is not hidden and the `.cart-dialog-unavailable` message is hidden after the dialog opens on the stocked available cart, leaving every existing assertion unchanged. Build and check with `$janissary/scripts/run.mjs check-diff`.
3. Read `product/specs/taco-menu.md` and confirm the Checkout section already states the unchanged listing and failure-only dialog message, so no spec or help edit is made. Build and check with `$janissary/scripts/run.mjs check-diff`.

## UI design

1. The dialog presentation is unchanged: on a normal available open the unavailable message stays hidden, the empty cart shows “Your cart is empty.” with no lines container, and a stocked cart shows its selection lines with no unavailable message.
2. The failure presentation is unchanged: a failed Cancel still reveals the dialog-unavailable message with Close focused inside the open dialog.

## Tests

- Requirement 1 — “checkout requirement 4: opens an empty cart with zero totals and disabled Pay now” in `src/cart.test.ts` additionally asserts `.cart-lines` hidden is true and `.cart-dialog-unavailable` hidden is true; inverting `lines.hidden` or `dialogUnavailable.hidden` in `renderCartDialog` makes this case fail, and restoring them makes it pass.
- Requirement 2 — “checkout requirements 1 to 3: lists selections in page order with labels, totals and icon count” in `src/cart.test.ts` additionally asserts `.cart-lines` hidden is false and `.cart-dialog-unavailable` hidden is true; inverting either assignment makes this case fail on the stocked open, and restoring them makes it pass.
- Requirement 3 — the failed-Cancel case “checkout requirements 8 and 9: a failed Cancel stays open on Close and Close dismisses to the page message” and every other existing dialog case in `src/cart.test.ts` must keep passing unchanged.

## Out of scope

Any other backlog entry on this branch, any change to production visibility logic, dialog contents, totals, focus behavior or storage-failure presentation, any edit to the completed menu-checkout-cart plans, and any help or `documentation/user-documentation/` or `documentation/developer-documentation/` change — user and developer documentation is owned by `update-documentation.md`, not by a feature PR or plan, and there is no `help/` tree in this project.

## Verification

Run `$janissary/scripts/run.mjs check-diff` after each implementation step and after the test change (`npm run check` is never run). Concrete manual check: temporarily invert only `lines.hidden` in `renderCartDialog`, run `$janissary/scripts/run.mjs check-diff`, and confirm both normal-open cases fail; restore it, temporarily invert only `dialogUnavailable.hidden` on the available-open path, confirm both cases fail again, and restore it and confirm the check passes. A suite that stays green under either inversion shows the fix is incomplete. Finally, open the dialog on an empty cart and on a stocked cart and confirm the lines container and unavailable message match the asserted hidden states while the totals and Pay now look as before.
