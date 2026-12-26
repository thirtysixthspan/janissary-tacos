# Use the singular accessible name for a one-item cart button
**Complexity: 2/10** — 2 added lines, 1 file, 3 requirements and 3 scenarios (p=3.60)

## Goal

The fixed cart button announces itself to screen readers as “Checkout cart, 1 items” when exactly one item is selected, because `updateCartIcon` in `src/cart-dialog.ts` builds its accessible name from a fixed plural template for every count. The backlog entry for pull request 13 reports this ungrammatical name, which sighted users never see because the visible badge shows only the number. Making the noun agree with the count gives assistive-technology users the same trustworthy count sighted users get, at the moment they are checking how much they selected before opening the dialog.

## Requirements

1. With exactly one item selected, the cart button's accessible name is “Checkout cart, 1 item”.
2. With zero selected items and with more than one selected item, the accessible name keeps the existing plural form “Checkout cart, 0 items” and “Checkout cart, [count] items” respectively.
3. The visible badge count, the button's hidden state on storage failure, and every dialog behavior are unchanged.

## Design decisions

- In `updateCartIcon` at `src/cart-dialog.ts:61`, choose the noun by count — `item` only when the summary count is exactly one, `items` otherwise — keeping the rest of the template `Checkout cart, ${count} ...` unchanged. This is the smallest change that fixes the reported name at the single place that sets it.
- Keep the subplan 4 exact-label wording as the template and treat it as the plural form: `menu-checkout-cart-4-checkout-dialog.md` requirement 1 states the accessible name is exactly “Checkout cart, [count] items”. Read literally for a count of one, that template produces the reported bug, so the singular is the grammatical instance of the same label rather than a new label. The pattern, the “Checkout cart,” stem and the count are all preserved; only the noun's number agrees with the count. Dropping the noun or the count instead would remove information the subplan promises and would break the name screen-reader users rely on for 0 and for counts above one, whereas “1 item” is exactly what a screen reader should announce for a single selected item and keeps the name consistent in structure across counts.
- Leave the static initial markup at `src/cart-dialog.ts:10` unchanged: its “Checkout cart, 0 items” is already the correct plural for zero, and `updateCartIcon` overwrites the label on setup and on every change.
- Update the Checkout section of `product/specs/taco-menu.md` to state the singular accessible name for one item alongside the plural form, since the spec is the user-visible description of the icon.

## Preserved behavior

1. An empty cart shows a visible count of 0 and the accessible name “Checkout cart, 0 items”. The regression that must never occur is the zero case taking the singular form or losing its name. Representative test: “checkout requirement 4: opens an empty cart with zero totals and disabled Pay now” in `src/cart.test.ts`.
2. A cart with three selected items shows a visible count of 3 and the accessible name “Checkout cart, 3 items”, and the dialog lists the selections. The regression that must never occur is a count above one taking the singular form or the dialog listing changing. Representative test: “checkout requirements 1 to 3: lists selections in page order with labels, totals and icon count” in `src/cart.test.ts`.
3. Cancel clears the cart back to a visible count of 0 with the accessible name “Checkout cart, 0 items”. The regression that must never occur is a stale “1 item” name surviving a clear. Representative test: “checkout requirements 5 to 7: Pay now is inert, a simulated Escape close preserves selections and Cancel clears through reload” in `src/cart.test.ts`.

## Assumptions

1. `src/cart-dialog.ts:61` `button.setAttribute('aria-label', `Checkout cart, ${summary.count} items`)` is the only place that sets the cart button's accessible name after page setup.
2. `src/cart-dialog.ts:10` `<button type="button" class="cart-button" aria-label="Checkout cart, 0 items">` is the initial markup name and is correct for zero.
3. `src/cart-dialog.ts:58` `function updateCartIcon()` sets the visible count from `summary.count` at line 60 and the accessible name at line 61 on every setup, save and failure refresh.
4. `src/cart.test.ts:848` asserts “Checkout cart, 0 items”, `src/cart.test.ts:882` asserts “Checkout cart, 3 items”, and `src/cart.test.ts:937` asserts “Checkout cart, 0 items” after Cancel, with no assertion at a count of exactly one.
5. `product/plans/complete/menu-checkout-cart-4-checkout-dialog.md:12` requirement 1 states the accessible name is exactly “Checkout cart, [count] items”.
6. `product/specs/taco-menu.md:31` Checkout states the icon has “a visible count of the total selected items including duplicates and zero when the cart is empty”.

## Existing functionality

1. Reuse `updateCartIcon` at `src/cart-dialog.ts:58`, which already derives the visible count and accessible name together from `cart.summary().count`; only the noun choice inside its label template changes.
2. Reuse the page test helpers `loadPage` at `src/cart.test.ts:566`, `increaseFor` at `src/cart.test.ts:584` and `cartButton` at `src/cart.test.ts:608` to select exactly one item and read the button's accessible name, following the neighboring label assertions at lines 848, 882 and 937.

## Implementation steps

1. In `src/cart-dialog.ts`, change the label template in `updateCartIcon` so the noun is `item` when the summary count is exactly one and `items` otherwise, leaving the visible count and hidden assignments unchanged. Build and check with `$janissary/scripts/run.mjs check-diff`.
2. In `src/cart.test.ts`, add a case that loads the page, selects exactly one item through its quantity control, and asserts the visible count is `1` and the accessible name is “Checkout cart, 1 item”, leaving the existing 0-item and 3-item assertions unchanged. Build and check with `$janissary/scripts/run.mjs check-diff`.
3. In `product/specs/taco-menu.md`, extend the Checkout section to state the button's accessible name, singular for one item and plural otherwise. Build and check with `$janissary/scripts/run.mjs check-diff`.

## UI design

1. The fixed cart button's visible badge is unchanged — a bare number, including `1` — while its accessible name, heard only through assistive technology, becomes “Checkout cart, 1 item” at a count of one and stays “Checkout cart, [count] items” at zero and above one. Focus placement, size, styling and the hidden-on-failure swap are untouched, matching the existing component at `src/cart-dialog.ts:10`.

## Tests

- Requirement 1 — a new case in `src/cart.test.ts` selects one item and asserts the accessible name “Checkout cart, 1 item” with visible count `1`; reduction check: reverting the noun choice to the fixed plural template makes this case fail with “Checkout cart, 1 items”, and restoring it makes the case pass.
- Requirement 2 — the existing assertions in “checkout requirement 4: opens an empty cart with zero totals and disabled Pay now” (0 items) and “checkout requirements 1 to 3: lists selections in page order with labels, totals and icon count” (3 items) in `src/cart.test.ts` must keep passing unchanged.
- Requirement 3 — the existing assertions in “checkout requirements 5 to 7: Pay now is inert, a simulated Escape close preserves selections and Cancel clears through reload” in `src/cart.test.ts`, including the “Checkout cart, 0 items” name after Cancel, must keep passing unchanged.

## Out of scope

Any other backlog entry on this branch, any change to the visible badge, dialog contents, totals, focus behavior or storage-failure presentation, any edit to the completed subplan 4 text, and any help or documentation-tree change — no help page describes this accessible name and there is no `help/` tree in this project.

## Verification

Run `$janissary/scripts/run.mjs check-diff` after each implementation step and after the tests (`npm run check` is never run). Concrete manual check: load the menu page, increase one item's quantity once, and confirm the fixed cart button's accessible name is “Checkout cart, 1 item” while the badge shows `1`; with the noun choice reverted the same interaction announces “Checkout cart, 1 items” and the new test fails, so a suite that stays green under that revert shows the fix is incomplete.
