# Share one cart-unavailable message between the page and the dialog
**Complexity: 3/10** — ~8 added lines, 3 files, 4 requirements and 4 scenarios (p=4.38)

## Goal

The cart-unavailable failure message is currently defined twice in production code: `ensureCartUnavailableMessage` in `src/cart-controls.ts` creates the page message with the text “Cart unavailable. Please call ahead to order.”, and the `cartSection` markup in `src/cart-dialog.ts` hardcodes that same sentence in a separate `.cart-dialog-unavailable` element, while `src/cart.css` repeats the same padding, border-radius, background, color and font-weight declarations in both the `.cart-unavailable` and `.cart-dialog-unavailable` rules. Defining the wording and the shared styling once, and using that single definition in both presentations, means a future wording or styling change cannot be applied to one presentation and missed in the other, leaving the page and the dialog showing different copy or styling for the same storage failure.

## Requirements

1. The page message and the dialog message show exactly the same text, “Cart unavailable. Please call ahead to order.”, from a single production definition, with no second hardcoded copy of that sentence in `src/cart-dialog.ts` or `src/cart-controls.ts`.
2. The page and dialog messages share one definition of their common styling — padding, border-radius, background, color and font-weight — in `src/cart.css`, while the dialog presentation keeps only its additional top margin and the page presentation keeps only its focus-visible outline.
3. Exactly one page `.cart-unavailable` message exists, and the dialog element keeps its distinct `.cart-dialog-unavailable` class, so page-message lookup, counting and focus behavior are unchanged.
4. Dialog failure behavior is unchanged: a failed Cancel keeps the dialog open, reveals the dialog message and Close button, disables the quantity controls, hides the cart icon, and Close or Escape dismissal returns focus to the single page message.

## Design decisions

- Export one `cartUnavailableMessage` constant from `src/cart-controls.ts`, where the page message is created, set the page message text from it in `ensureCartUnavailableMessage`, and import it in `src/cart-dialog.ts` to interpolate into the `cartSection` markup, replacing the hardcoded sentence there. This keeps the wording with the module that already owns page-message creation and reuse, and the dialog already imports page-message helpers from that module.
- In `src/cart.css`, put the shared declarations in one grouped rule for `.cart-unavailable` and `.cart-dialog-unavailable`, keep the existing nested focus-visible outline on the page rule alone, and leave the dialog-nested rule with only `margin-top: 16px`.
- Do not add the `cart-unavailable` class to the dialog element to share CSS: `ensureCartUnavailableMessage` finds the page message with `querySelector('.cart-unavailable')` and prepends it into `main`, so a dialog element carrying that class before the page message exists would be moved out of the dialog, and document-wide counts of `.cart-unavailable` would no longer be exactly one page copy.
- Keep the exact literal text asserted in `src/cart.test.ts` and in `product/specs/taco-menu.md`, rather than replacing expectations with the exported constant, so the tests still pin the user-visible wording from the spec instead of agreeing with the production constant by construction; add an explicit assertion that the dialog and page messages in the failed-Cancel scenario show the same text, and that the dialog element does not carry the page class.

## Preserved behavior

1. On a load failure every stepper is disabled and exactly one page message is the first child of `main` with `tabindex="-1"` and without focus. The regression that must never occur is a second `.cart-unavailable` element, a message elsewhere, or focus moving on load. Representative test: “requirement 6: disables every stepper and shows the call-ahead message on a load failure” in `src/cart.test.ts`.
2. On a stepper write failure the count keeps its last saved value, every stepper is disabled, and focus moves to the single page message. The regression that must never occur is the count advancing, controls staying enabled, or focus staying on the stepper. Representative test: “requirement 6: keeps the last saved quantity and focuses the message on a write failure” in `src/cart.test.ts`.
3. On a failed Cancel the dialog stays open, the dialog message and Close appear, Close takes focus, the cart icon hides, and exactly one page message exists at the top of `main`; Close then dismisses to that page message. The regression that must never occur is the dialog closing, cancelling the last saved quantities, or focus returning to the hidden cart icon. Representative test: “checkout requirements 8 and 9: a failed Cancel stays open on Close and Close dismisses to the page message” in `src/cart.test.ts`.
4. On a load failure the cart icon is hidden and activating it does not open the dialog. The regression that must never occur is the dialog newly opening over an unavailable cart. Representative test: “checkout requirement 10: a load failure replaces the icon with one page message and the dialog cannot newly open” in `src/cart.test.ts`.

## Assumptions

1. `src/cart-controls.ts:42` sets `message.textContent = 'Cart unavailable. Please call ahead to order.'` as the only production definition of the page wording.
2. `src/cart-dialog.ts:16` hardcodes `<p class="cart-dialog-unavailable" hidden>Cart unavailable. Please call ahead to order.</p>` as the only other production copy of the sentence.
3. `src/cart.css:41` begins the `.cart-unavailable` rule whose declarations at lines 42–46 are padding, border-radius, background, color and font-weight, with the focus-visible outline nested at lines 48–51.
4. `src/cart.css:136` begins the nested `.cart-dialog-unavailable` rule repeating those five declarations at lines 138–142 and adding only `margin-top: 16px` at line 137.
5. `src/cart-dialog.ts:47` selects the dialog message by `.cart-dialog-unavailable`, `src/cart-dialog.ts:90` and `src/cart-dialog.ts:108` toggle its `hidden` state, and `src/cart-controls.ts:37` selects the page message by `.cart-unavailable`.
6. `product/specs/taco-menu.md:27` and `product/specs/taco-menu.md:31` already state the exact message text for the page and dialog presentations, so no spec wording changes.

## Existing functionality

1. Reuse `ensureCartUnavailableMessage` at `src/cart-controls.ts:35`, which creates or reuses the single page message, sets its text and `tabIndex`, and prepends it as the first child of `main`; only its text assignment source changes.
2. Reuse `failQuantityControls` at `src/cart-controls.ts:57` and the failed-Cancel path in `setupCartDialog` at `src/cart-dialog.ts:105`, which disable the steppers and reveal the dialog message without focusing the page message until dismissal.
3. Reuse the `cartSection` markup exported at `src/cart-dialog.ts:9` and inserted once by `src/main.ts`, interpolating the shared constant into its existing dialog-message element instead of adding a new element.

## Implementation steps

1. In `src/cart-controls.ts`, export the single `cartUnavailableMessage` constant with the exact sentence and assign it in `ensureCartUnavailableMessage`; in `src/cart-dialog.ts`, import that constant and interpolate it into the existing `.cart-dialog-unavailable` element in `cartSection`, removing the hardcoded sentence. Build and check with `$janissary/scripts/run.mjs check-diff`.
2. In `src/cart.css`, combine `.cart-unavailable` and `.cart-dialog-unavailable` into one grouped rule carrying the five shared declarations, keep the focus-visible outline on `.cart-unavailable` alone, and reduce the dialog-nested `.cart-dialog-unavailable` rule to its top margin only. Build and check with `$janissary/scripts/run.mjs check-diff`.
3. In `src/cart.test.ts`, extend the failed-Cancel case to assert the dialog and page messages have the same text, the dialog element carries `.cart-dialog-unavailable` and not `cart-unavailable`, and the document still contains exactly one `.cart-unavailable` element, leaving the existing literal-text assertions unchanged. Build and check with `$janissary/scripts/run.mjs check-diff`.

## UI design

1. The page presentation is unchanged: on storage failure the red, cream-text message with 12px/16px padding, 8px radius and bold text appears as the first element in `main`, before the menu sections, and can receive focus with its existing outline.
2. The dialog presentation is unchanged: the same message, with the same padding, radius, colors and weight plus a 16px top margin below the “Checkout cart” heading, appears inside the open dialog with a Close button, and dismissal moves focus to the page message at the top of the menu.

## Tests

- Requirement 1 — the existing literal assertions in the load-failure, write-failure and failed-Cancel cases in `src/cart.test.ts` must keep passing with “Cart unavailable. Please call ahead to order.” on both the page and dialog messages; the failed-Cancel case additionally asserts the two messages have identical text, so a wording change applied to only one production definition fails that case.
- Requirement 2 — the existing load, write and failed-Cancel cases must keep passing unchanged, and reading `src/cart.css` after the change shows the five shared declarations only in the single grouped rule; if the dialog rule again carried its own copy, that reading fails even though jsdom does not apply the stylesheet.
- Requirement 3 — the failed-Cancel case asserts exactly one `.cart-unavailable` element in the document and that the dialog message element has class `cart-dialog-unavailable` without `cart-unavailable`; giving the dialog element the page class makes the count two and fails the case.
- Requirement 4 — “checkout requirements 8 and 9: a failed Cancel stays open on Close and Close dismisses to the page message” and “checkout requirement 9: a simulated Escape close after a failed Cancel returns focus to the page message” in `src/cart.test.ts` must keep passing unchanged.

## Out of scope

Any other backlog entry on this branch, including the dialog tax label and the empty/stocked dialog visibility assertions, any change to the visible wording, dialog contents, totals, focus behavior or storage-failure presentation, any edit to the completed menu-checkout-cart plans, and any help or `documentation/user-documentation/` or `documentation/developer-documentation/` change — there is no `help/` tree in this project. The user-visible text is unchanged, so `product/specs/taco-menu.md` needs no edit.

## Verification

Run `$janissary/scripts/run.mjs check-diff` after each implementation step and after the tests (`npm run check` is never run). Concrete manual check: search production sources under `src/` excluding tests for the sentence “Cart unavailable. Please call ahead to order.” — it appears only in the single exported constant definition — and read the two message rules in `src/cart.css` — the five shared declarations appear only in the grouped rule, with the dialog-nested rule carrying only its top margin. Load the menu page with storage failing, confirm one page message at the top of the menu and a hidden cart icon; then, on a working page, open the dialog, force the Cancel save to fail, and confirm the dialog shows the identical message with Close focused and that Close returns focus to the single page message. With the dialog markup reverted to a different hardcoded sentence, the failed-Cancel test fails on the identical-text assertion, so a suite that stays green under that revert shows the fix is incomplete.
