# Pin an unreadable price marking a fresh cart unavailable
**Complexity: 1/10** — test-only change, 0 production lines or files, 2 requirements and 2 scenarios (p=2.76)

## Goal

Prove that an unreadable catalog price alone marks a fresh cart unavailable. The existing unreadable-price tests in `src/cart.test.ts` always store a quantity for the unreadable `a-item`, so an implementation that only set a persistent unavailable flag when load encountered a stored unreadable quantity would pass them while reporting a fresh cart over the same catalog as available. The fresh-cart case has to be pinned directly.

## Requirements

1. A fresh cart built over a catalog whose first `a-item` price cannot be read, with no stored record, reports `unavailable` true, excludes `a-item`, loads no quantities and summarizes as empty.
2. A fresh cart built over the same catalog with a stored record holding only `{ 'b-item': 2 }` reports `unavailable` true, loads only the `b-item` quantity and summarizes only the `b-item` line.

## Design decisions

- Add one test in `src/cart.test.ts` covering both stored-record rows (absent and clean `{ 'b-item': 2 }`) against one unreadable catalog whose first entry is `a-item` at `$4.999` followed by readable `b-item` at `$2.00`, mirroring the existing unreadable-price tests’ catalog shape and assertions.
- Make no production change in `src/cart.ts`: `hasUnreadablePrice` is set while building the catalog and the `unavailable` getter combines it with the storage flag, so a fresh cart over an unreadable catalog is already unavailable before any stored record is read.
- Leave `product/specs/taco-menu.md` unchanged: the Cart summary section already states that an item whose price cannot be read is not counted and the cart is unavailable. No help page describes a changed command, flag or key binding, and there is no `help/` tree in this project.

## Preserved behavior

1. An unreadable first entry with a stored quantity for it is excluded and marks the cart unavailable, while a readable sibling still summarizes. The regression that must never occur is the unreadable entry reappearing in quantities or totals. Representative test: “excludes an entry whose price cannot be read and marks the cart unavailable” in `src/cart.test.ts`.
2. Saving a readable entry on a cart with an unreadable price updates storage and quantities but leaves the cart unavailable, and saving the unreadable id is rejected. The regression that must never occur is a successful save clearing the unreadable-price unavailable state. Representative test: “keeps a cart with an unreadable price unavailable after saving a readable entry and rejects the unreadable id” in `src/cart.test.ts`.
3. A readable `$0.00` price is still a readable zero and does not mark the cart unavailable, and duplicated ids still keep only the first entry’s name, price and position. The regression that must never occur is treating a readable zero as unreadable or letting a later duplicate rescue an unreadable first entry. Representative tests: “treats a readable $0.00 price as zero without marking the cart unavailable”, “ignores an unreadable duplicate price after a readable first entry” and “does not rescue an unreadable first entry with a readable duplicate” in `src/cart.test.ts`.

## Assumptions

1. `src/cart.test.ts:291` `it('excludes an entry whose price cannot be read and marks the cart unavailable'` builds its cart at `src/cart.test.ts:297` with a stored record holding `{ 'a-item': 2, 'b-item': 1 }` at `src/cart.test.ts:298`.
2. `src/cart.test.ts:314` `it('keeps a cart with an unreadable price unavailable after saving a readable entry and rejects the unreadable id'` also starts from that stored record at `src/cart.test.ts:319`, so neither existing test builds a fresh cart over an unreadable catalog with an absent or clean stored record.
3. `src/cart.ts:72` `let hasUnreadablePrice = false` is set to true at `src/cart.ts:80` while the catalog is built when `priceCents === null`, before storage is read at `src/cart.ts:96`.
4. `src/cart.ts:173` `get unavailable()` returns `unavailable || hasUnreadablePrice` at `src/cart.ts:174`, so the unreadable catalog alone marks a fresh cart unavailable regardless of the stored record.
5. `product/specs/taco-menu.md:27` Cart summary already states an item whose price cannot be read is not counted in the cart and the cart is unavailable.

## Existing functionality

1. Reuse the unreadable catalog shape at `src/cart.test.ts:293` — unreadable `a-item` first, readable `b-item` at `$2.00` second.
2. Reuse `createFakeStorage` at `src/cart.test.ts:12`, whose absent record makes `getItem` return `null`, and the stored-record JSON form used by the existing unreadable tests.
3. Reuse the full-summary assertion shape of the existing unreadable-price test at `src/cart.test.ts:302`, including count, subtotal, tax rounded once and total.

## Implementation steps

1. In `src/cart.test.ts`, beside the existing unreadable-price tests, add a test that builds a fresh cart over an unreadable-`a-item` catalog twice: once with no stored record, asserting quantities `{}`, unavailable true and the zero summary; and once with only `{ 'b-item': 2 }` stored, asserting quantities `{ 'b-item': 2 }`, unavailable true and only the `b-item` summary line at 400 cents, count 2, subtotal 400, tax 33 and total 433. No production code changes. Build and check with `$janissary/scripts/run.mjs check-diff`.
2. Read `product/specs/taco-menu.md` and confirm no spec change is needed, because the new test pins behavior the Cart summary section already states. Build and check with `$janissary/scripts/run.mjs check-diff`.

## Tests

- Requirement 1 — in `src/cart.test.ts`, the absent-record row of the new test asserts empty quantities, unavailable true and the zero summary over an unreadable catalog; this fails against an implementation that marks unavailable only when load encounters a stored unreadable quantity.
- Requirement 2 — in `src/cart.test.ts`, the clean-record row of the new test asserts only `{ 'b-item': 2 }` loaded, unavailable true and only the `b-item` line; this fails against the same load-only implementation.
- Preserved behavior — the existing unreadable-price, duplicate-id and readable-zero tests named above must keep passing unchanged.

## Out of scope

Any change to cart behavior in `src/cart.ts`, any other cart test, any spec or help wording, accepting new price formats for unreadable prices, and the ready subplans’ quantity-control and checkout-dialog work.

## Verification

Run `$janissary/scripts/run.mjs check-diff` after adding the test (this project has no `check:diff` npm script, and `npm run check` is never run). Concrete manual check through the new test case itself: a fresh cart over `$4.999` `a-item` and `$2.00` `b-item` with no stored record reports unavailable true with the zero summary, and the same cart with only `{ 'b-item': 2 }` stored reports unavailable true with only the 400-cent `b-item` line; unavailable false in either row shows the fix is incomplete.
