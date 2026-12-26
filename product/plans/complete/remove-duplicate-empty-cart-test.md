# Remove the duplicate empty-cart zero-summary test
**Complexity: 1/10** — test-only change, 0 production lines or files, 2 requirements and 2 scenarios (p=2.76)

## Goal

Keep exactly one assertion of the zero summary for an empty cart. The “gives zero count and zero amounts for an empty cart” test in `src/cart.test.ts` builds a cart with no stored record and asserts only the zero summary, which the absent-record row of “loads absent, malformed and non-object records as an empty available cart” already asserts together with empty quantities and availability, so the duplicated expectation has to be maintained in two places for no additional coverage.

## Requirements

1. An absent stored record still loads as an empty available cart whose summary is `lines: []`, `count: 0`, `subtotalCents: 0`, `taxCents: 0` and `totalCents: 0`.
2. No separate empty-cart test remains that rebuilds the same absent-record cart through the same path and asserts only that same zero summary.

## Design decisions

- Delete the whole “gives zero count and zero amounts for an empty cart” test from `src/cart.test.ts` rather than merging or rewriting it: its setup and assertion are already covered by the absent row (`{}`) of the loads-absent test, which additionally asserts quantities `{}` and unavailable false.
- Make no production change in `src/cart.ts`: an absent record leaves quantities empty and the summary derives zero count and amounts from an empty selection, which is the behavior both tests already pass against.
- Leave `product/specs/taco-menu.md` unchanged: removing a duplicate test changes no user-visible cart behavior, and the Cart summary section already states the summary rules that remain in force. No help page describes a changed command, flag or key binding, and there is no `help/` tree in this project.

## Preserved behavior

1. Absent, malformed and non-object stored records still load as an empty available cart with the zero summary. The regression that must never occur is an empty cart reporting a nonzero count or amount, or an absent record being treated as unavailable. Representative test: “loads absent, malformed and non-object records as an empty available cart” in `src/cart.test.ts`.
2. Nonempty summaries still derive lines in catalog order with count, subtotal, tax rounded once and total. The regression that must never occur is the zero-summary cleanup disturbing a populated cart’s amounts. Representative test: “derives lines in catalog page order regardless of stored key order, counting duplicates” in `src/cart.test.ts`.

## Assumptions

1. `src/cart.test.ts:85` `it('loads absent, malformed and non-object records as an empty available cart'` has an absent row `{}` at `src/cart.test.ts:87` that builds the cart with `createFakeStorage(initial)` at `src/cart.test.ts:95`.
2. That absent row asserts quantities `{}` at `src/cart.test.ts:96`, unavailable false at `src/cart.test.ts:97` and the zero summary at `src/cart.test.ts:98`, including `count: 0` at `src/cart.test.ts:100`, `subtotalCents: 0` at `src/cart.test.ts:101`, `taxCents: 0` at `src/cart.test.ts:102` and `totalCents: 0` at `src/cart.test.ts:103`.
3. `src/cart.test.ts:395` `it('gives zero count and zero amounts for an empty cart'` builds `createCart(catalog, createFakeStorage())` with no stored record at `src/cart.test.ts:396` and asserts only the same zero summary at `src/cart.test.ts:397`.
4. `src/cart.ts:97` `if (raw !== null)` skips parsing for an absent record, and `summary` at `src/cart.ts:141` derives count and subtotal from quantities defaulting to `0` at `src/cart.ts:146`, so both tests exercise the same null-record path.

## Existing functionality

1. Reuse the absent-row loop assertions at `src/cart.test.ts:94` — quantities `{}`, unavailable false and the zero summary — which already pin every assertion the duplicate empty-cart test makes.
2. Reuse the `catalog` at `src/cart.test.ts:6` and `createFakeStorage` at `src/cart.test.ts:12`, whose absent record makes `getItem` return `null` through `map.get(key) ?? null` at `src/cart.test.ts:22`.

## Implementation steps

1. In `src/cart.test.ts`, delete the “gives zero count and zero amounts for an empty cart” test block at `src/cart.test.ts:395`, leaving the loads-absent test and every other test byte-for-byte unchanged. No production code changes. Build and check with `$janissary/scripts/run.mjs check-diff`.
2. Read `product/specs/taco-menu.md` and confirm no spec change is needed, because the deletion changes no user-visible behavior and the Cart summary section remains accurate. Build and check with `$janissary/scripts/run.mjs check-diff`.

## Tests

- Requirement 1 — in `src/cart.test.ts`, the absent row of “loads absent, malformed and non-object records as an empty available cart” still asserts empty quantities, unavailable false and the zero summary.
- Requirement 2 — no remaining test builds a no-record cart solely to re-assert that zero summary; the deleted block is gone and no replacement test is added.
- Preserved behavior — the populated-summary test named above must keep passing unchanged, proving the cleanup did not disturb nonempty amounts.

## Out of scope

Any change to cart behavior in `src/cart.ts`, any other cart test, any spec or help wording, and the ready subplans’ quantity-control and checkout-dialog work.

## Verification

Run `$janissary/scripts/run.mjs check-diff` after the test deletion (this project has no `check:diff` npm script, and `npm run check` is never run). Concrete manual check through the remaining test case itself: the absent-record row loads an empty available cart with `count: 0` and all amounts `0`; if that row is removed or its zero summary changes, the empty-cart expectation is no longer pinned exactly once and this fix has failed.
