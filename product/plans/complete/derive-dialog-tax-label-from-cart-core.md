# Derive the dialog tax label from the cart core tax rate
**Complexity: 2/10** — ~4 added production lines, 2 files, 3 requirements and 3 scenarios (p=3.89)

## Goal

The checkout dialog tax label is currently maintained as text separately from the rate the cart core uses to compute tax. The `cartSection` totals row in `src/cart-dialog.ts` hardcodes “Sample tax (8.25%)”, while `summary` in `src/cart.ts` computes tax from the inline basis-point arithmetic `825`, with no named or exported rate for the label to derive from. Defining the rate once in the cart core and deriving both the calculation and the dialog label from it means a future rate change cannot leave the dialog labelling tax at the old rate while totals are computed at the new rate. The recorded backlog entry is: “The dialog's tax label hardcodes the tax rate instead of deriving it from the cart core's calculation.”

## Requirements

1. The cart core owns one exported tax rate, in basis points, whose current value preserves the existing 8.25% rate, and `summary` computes tax using that exported rate with the existing rounding once to the nearest cent, half cents rounded up.
2. The dialog tax label is derived from that same exported core rate, with no hardcoded tax-rate literal for the label remaining in `src/cart-dialog.ts`.
3. At the current rate the user-visible dialog is unchanged: it still shows “Sample tax (8.25%)”, and the listing case still shows a $15.50 subtotal, $1.28 tax and $16.78 total, while an empty cart still shows $0.00 amounts.

## Design decisions

- Export `taxRateBasisPoints` from `src/cart.ts` beside the existing exported `maxQuantity`, set it to the current 825 basis points, and use it in the `summary` tax calculation in place of the inline literal, leaving the existing half-up rounding arithmetic unchanged. Integer basis points keep the calculation exact and give the dialog a unit it can format without floating-point percent arithmetic.
- In `src/cart-dialog.ts`, import the exported rate from `./cart.js` together with the existing `Cart` type, format those basis points as a percent with two fraction digits for display, and interpolate that formatted percent into the existing tax-label span in `cartSection`. The core owns the rate value; formatting it for display remains the dialog's responsibility.
- Keep the literal “Sample tax (8.25%)” and the literal amounts in `src/cart.test.ts` and `product/specs/taco-menu.md`, rather than deriving test expectations from the exported constant, so the tests and spec continue to pin the user-visible value from the requirement instead of agreeing with the production constant by construction. Tighten the listing case to assert the exact tax-row text joining that label and the $1.28 amount.
- Make no spec or help change: the visible label, amounts and behavior are unchanged, and the Checkout spec already states “Sample tax (8.25%)”. There is no `help/` tree in this project and no command, flag or key binding changes.

## Preserved behavior

1. Tax is still rounded once on the subtotal, with half cents rounded up, and added to the subtotal. The regression that must never occur is a fractional-cent, per-line or banker's-rounding tax. Representative test: “rounds tax once on the subtotal with half cents rounded up” in `src/cart.test.ts`.
2. Populated summaries still derive lines in catalog page order with count, subtotal, tax and total in integer cents. The regression that must never occur is the shared rate changing a populated cart's amounts at the current rate. Representative test: “derives lines in catalog page order regardless of stored key order, counting duplicates” in `src/cart.test.ts`.
3. The stocked dialog still lists selections in page order with the Subtotal, Sample tax (8.25%) and Total labels, the existing totals, an enabled Pay now and the empty message hidden. The regression that must never occur is the label or amounts changing, or Pay now or the empty message changing state. Representative test: “checkout requirements 1 to 3: lists selections in page order with labels, totals and icon count” in `src/cart.test.ts`.
4. An empty cart still opens with “Your cart is empty.”, $0.00 Subtotal, tax and Total, enabled Cancel and disabled Pay now. The regression that must never occur is an empty cart showing a nonzero tax or an enabled Pay now. Representative test: “checkout requirement 4: opens an empty cart with zero totals and disabled Pay now” in `src/cart.test.ts`.

## Assumptions

1. `src/cart.ts:35` `export const maxQuantity = 10` is the neighboring exported-core-constant pattern for a shared value.
2. `src/cart.ts:159` `const taxCents = Math.floor((subtotalCents * 825 + 5000) / 10000)` is the only production tax calculation and the only production use of the `825` literal.
3. `src/cart-dialog.ts:1` `import type { Cart } from './cart.js'` is currently a type-only import from the core, so no core value is yet imported by the dialog.
4. `src/cart-dialog.ts:24` `<span>Sample tax (8.25%)</span>` hardcodes the label percent separately from the core calculation.
5. `src/cart.test.ts:902` asserts `Sample tax (8.25%)` by containment in the dialog listing case, with the $15.50 subtotal, $1.28 tax and $16.78 total asserted at `src/cart.test.ts:904`, `src/cart.test.ts:905` and `src/cart.test.ts:906`.
6. `product/specs/taco-menu.md:31` in the Checkout section already states “Sample tax (8.25%)”, so the unchanged visible label needs no spec edit.

## Existing functionality

1. Reuse `summary` at `src/cart.ts:141`, whose tax calculation at `src/cart.ts:159` already derives tax from the subtotal with the rounding this fix preserves; only the source of the rate changes.
2. Reuse `cartSection` at `src/cart-dialog.ts:10`, inserted by `src/main.ts` at `src/main.ts:101`, interpolating the derived percent into its existing tax-label span instead of adding new markup.
3. Reuse the display-formatting pattern of `formatCents` at `src/cart-dialog.ts:35`, which formats a core cent value for the adjacent tax amount; the percent formatting follows the same local, dialog-side display role.

## Implementation steps

1. In `src/cart.ts`, add the exported `taxRateBasisPoints` constant beside `maxQuantity` and use it in the `summary` tax calculation in place of the inline rate literal, leaving the rounding and every other summary field unchanged. Build and check with `$janissary/scripts/run.mjs check-diff`.
2. In `src/cart-dialog.ts`, import `taxRateBasisPoints` from `./cart.js` with the existing `Cart` type, format it as a two-fraction-digit percent for display, and interpolate that formatted percent into the existing tax-label span in `cartSection`, removing the hardcoded percent. Build and check with `$janissary/scripts/run.mjs check-diff`.
3. In `src/cart.test.ts`, tighten the dialog listing case to assert the exact tax-row text made of the literal spec label and the literal tax amount, leaving the existing literal label, subtotal, tax, total and icon assertions and every other test unchanged. Build and check with `$janissary/scripts/run.mjs check-diff`.
4. Read `product/specs/taco-menu.md` and confirm the Checkout section already states the unchanged “Sample tax (8.25%)” label, so no spec or help edit is made. Build and check with `$janissary/scripts/run.mjs check-diff`.

## UI design

1. The totals presentation is unchanged: inside the open dialog, after the selected lines, the rows still read Subtotal, Sample tax (8.25%) and Total in that order, with amounts rendered from the core summary.
2. The empty presentation is unchanged: an empty cart still shows “Your cart is empty.” with $0.00 for Subtotal, Sample tax (8.25%) and Total, an enabled Cancel button and a disabled Pay now button.

## Tests

- Requirement 1 — the core summary cases in `src/cart.test.ts`, including “rounds tax once on the subtotal with half cents rounded up” and “derives lines in catalog page order regardless of stored key order, counting duplicates”, must keep passing with their existing literal cent amounts at the current rate.
- Requirement 2 — reading the production sources after the change shows no tax-rate literal in `src/cart-dialog.ts`: the label percent comes from interpolating the formatted exported core rate. This reading is the check that rejects a re-hardcoded label, which the unchanged literal expectations alone cannot distinguish at the current rate.
- Requirement 3 — “checkout requirements 1 to 3: lists selections in page order with labels, totals and icon count” keeps asserting “Sample tax (8.25%)”, $15.50, $1.28 and $16.78, and additionally asserts the exact tax-row text joining the label and tax amount, so a label or amount divergence in that row fails the case.
- Preserved behavior — “checkout requirement 4: opens an empty cart with zero totals and disabled Pay now” must keep passing unchanged, proving the empty dialog still shows $0.00 tax under the derived label.

## Out of scope

The other recorded pull-request backlog entry about empty and stocked dialog visibility assertions, any change to the tax rate's value, the rounding rule, the summary shape or fields, the dialog's lines, amounts, focus or failure behavior, any spec wording change, and any `documentation/user-documentation/` or `documentation/developer-documentation/` change — user and developer documentation is owned by `update-documentation.md`, not by a feature PR or plan, and there is no `help/` tree in this project.

## Verification

Run `$janissary/scripts/run.mjs check-diff` after each implementation step and after the test change (`npm run check` and `npm --silent run check` are never run). Concrete manual check: search production sources under `src/` excluding tests for `8.25` and `825` — the percent text appears in no production file and the basis-point literal appears only in the single exported core constant definition. Then temporarily change only that exported core rate, run `$janissary/scripts/run.mjs check-diff`, and confirm the dialog listing case fails because the rendered label follows the core rate away from the spec-pinned “Sample tax (8.25%)” tax row; restore the current rate and confirm the check passes again. A suite that stays green on the label under that temporary core-only change shows the fix is incomplete. Finally, open the checkout dialog for the listing selections and confirm the tax row reads “Sample tax (8.25%)” with $1.28 beside a $15.50 subtotal and $16.78 total.
