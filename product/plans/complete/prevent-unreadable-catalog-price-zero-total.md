# Prevent an unreadable catalog price from becoming a $0.00 cart line
**Complexity: 3/10** — ~15 added lines, 1 file, 6 requirements and 7 scenarios (p=4.61)

## Goal

A catalog price the cart parser cannot read must not silently become a free item. If a later price-format change makes a price such as `$4.999` or `$4.00 USD` unreadable to the existing parser, the affected item must drop out of the cart summary and the cart must report unavailable, instead of counting its quantity toward lines and count while contributing $0.00 to the subtotal, tax and total.

## Requirements

1. “A catalog price the parser cannot read is silently treated as $0.00 in cart totals.” When the first catalog entry for an id has a price the parser cannot read, that id produces no summary line, its stored quantity is not loaded, and it contributes nothing to count, subtotal, tax or total.
2. A cart built from a catalog containing such an unreadable first-entry price reports `unavailable` as true, so the existing call-ahead failure presentation in the later quantity-control and checkout-dialog subplans can disable ordering instead of selling the affected item for $0.00.
3. The unreadable-price unavailable state lasts for the life of that cart instance: a successful save of valid entries clears a storage failure as today, but does not clear the unreadable-price state, because the catalog cannot change within an instance.
4. A later duplicate catalog entry with an unreadable price is ignored when an earlier entry for the same id was readable, and a later readable duplicate does not rescue an id whose first entry was unreadable, because the first entry for an id supplies its name, price and position.
5. Saving a quantity for the unreadable id is rejected as an unknown id without writing storage or changing quantities, while saving valid entries of the same cart still writes and reloads as today.
6. Readable prices keep parsing exactly as today, including the real catalog prices and a legitimate `$0.00` price, which remains a readable zero and is not treated as unreadable.

## Design decisions

- Fail closed through the existing `unavailable` signal rather than throwing or returning $0.00: a bad price is a cart-trust failure like a storage failure, the menu and reviews stay usable, and the later subplans already disable ordering and show “Cart unavailable. Please call ahead to order.” from that flag.
- Keep the parser’s accepted format unchanged and return no cents for a non-matching price instead of 0, so `$4.999`, `$4.00 USD` and similar formats are unreadable rather than rounded, stripped or guessed.
- Exclude an unreadable first entry from the deduplicated catalog and from the known-id set used for loading and saving, so its quantity can neither appear in the summary nor be saved, while valid sibling entries still load, save and summarize.
- Track dedup seen ids separately from kept known ids: the first entry for an id still claims that id, later duplicates supply neither name nor price, and only a readable first entry is kept.
- Report unavailable from an unreadable price for the whole instance by combining it with the existing storage-failure flag in the `unavailable` getter, leaving the storage flag’s set-on-failure and clear-on-successful-save behavior unchanged.
- Change no exported interface shape, no real catalog data, and no summary, tax or storage arithmetic.

## Preserved behavior

1. With distinct readable catalog ids, summary lines still follow catalog page order regardless of stored key order, and the count still includes every unit of every selected quantity. The regression that must never occur is dropping or reordering a distinct readable item. Representative test: “derives lines in catalog page order regardless of stored key order, counting duplicates” in `src/cart.test.ts`.
2. The real catalog entries still load and summarize in page order, ignoring extra entry fields. The regression that must never occur is a distinct real item disappearing from the summary. Representative test: “accepts the real catalog entries in page order, ignoring extra entry fields” in `src/cart.test.ts`.
3. A duplicated catalog id still produces one summary line using the first entry’s name, price and position. The regression that must never occur is a later duplicate overriding the first entry or counting its quantity twice. Representative test: “uses the first entry name, price and position for a duplicated catalog id” in `src/cart.test.ts`.
4. Storage access and write failures still mark the cart unavailable, keep the last successfully saved quantities, and a later successful save still clears a storage unavailable. The regression that must never occur is a storage failure throwing into cart creation or a successful save leaving a recovered cart unavailable. Representative tests: “creates an empty unavailable cart when storage get throws” and “reports failed change and clear, marks unavailable and keeps the last saved quantities and summary” in `src/cart.test.ts`.

## Assumptions

1. `src/cart.ts:42` `function priceToCents(price: string): number` trims the price and matches an optional dollar sign, digits and an optional one or two decimal places, returning 0 when the pattern does not match.
2. `src/cart.ts:69` `const catalog` and `src/cart.ts:70` `const seenIds` build the deduplicated catalog in passed-in order inside `createCart`, and `src/cart.ts:82` `const knownIds = seenIds` makes every seen id known for loading and saving.
3. `src/cart.ts:166` `get unavailable()` returns the storage-failure flag, which `save` clears on a successful write at `src/cart.ts:130`.
4. The real catalog prices in `src/tacos.ts` and `src/refreshments.ts` are readable two-decimal dollar strings, so no real item becomes unreadable under this fix.

## Existing functionality

1. Reuse `priceToCents` at `src/cart.ts:42` and its existing pattern as the sole readable-price definition; only its no-match result changes.
2. Reuse the first-occurrence catalog loop and `seenIds` dedup in `createCart` at `src/cart.ts:69`, adding the unreadable-price exclusion and the kept known-id set where the catalog is built so loading, saving and summary stay consistent.
3. Reuse the storage `unavailable` flag and its getter at `src/cart.ts:86` and `src/cart.ts:166`, combining it with the unreadable-price state instead of adding a second failure flag to the `Cart` interface.
4. Reuse the page-order `summary` walk at `src/cart.ts:134` unchanged, including its once-rounded tax, since excluded ids never reach it.
5. Reuse the fake catalog and fake storage fixtures at `src/cart.test.ts:6` `catalog` and `src/cart.test.ts:12` `createFakeStorage` for the regression tests.

## Implementation steps

1. In `src/cart.ts`, change `priceToCents` to report unreadable prices distinctly from a readable zero, build the catalog in `createCart` keeping only readable first entries and deriving known ids from the kept entries, remember that an unreadable first entry was seen, and combine that state into the `unavailable` getter while leaving the storage flag, `save` and `summary` behavior otherwise unchanged. Build and check with `$janissary/scripts/run.mjs check-diff`.
2. In `src/cart.test.ts`, add regression cases beside the existing summary cases: a `$4.999` entry and a `$4.00 USD` entry each produce no line, no loaded quantity and no count or money contribution while a readable sibling still summarizes, with the cart unavailable; a successful save of the readable sibling still leaves the cart unavailable and saving the unreadable id is rejected without writing; a readable first entry followed by an unreadable duplicate stays readable and available; and an unreadable first entry followed by a readable duplicate stays excluded and unavailable. Build and check with `$janissary/scripts/run.mjs check-diff`.
3. Update `product/specs/taco-menu.md` Cart summary subsection with a short sentence stating that an item whose price cannot be read is not counted in the cart and the cart is unavailable. Build and check with `$janissary/scripts/run.mjs check-diff`.

## Tests

- Requirement 1 — in `src/cart.test.ts`, a cart whose `a-item` price is `$4.999` (and, in a second case, `$4.00 USD`) with stored quantities for both it and a readable `b-item` returns only the `b-item` line; this case fails before the fix with a $0.00 `a-item` line.
- Requirement 2 — the same cases assert `unavailable` is true and the unreadable quantity is absent from `quantities`, count, subtotal, tax and total.
- Requirement 3 — after a successful save of the readable sibling, the stored record and summary update as today while `unavailable` remains true.
- Requirement 4 — the duplicated-id cases assert that a later unreadable duplicate neither excludes nor reprices a readable first entry, and a later readable duplicate neither rescues nor reprices an unreadable first entry.
- Requirement 5 — saving the unreadable id returns false with storage and quantities unchanged, while saving the readable sibling returns true.
- Requirement 6 — the existing real-catalog, page-order and storage-failure tests keep passing unchanged, and a readable `$0.00` price still parses as zero without marking the cart unavailable.
- Preserved behavior — the existing page-order, real-catalog, duplicate-id and storage-failure tests named above must keep passing unchanged.

## Out of scope

The other recorded pull-request backlog entries, any change to the real catalog data in `src/tacos.ts` or `src/refreshments.ts`, expanding the parser to accept new price formats such as three decimal places or a trailing currency code, throwing on an unreadable price, any DOM, quantity-control or checkout-dialog wiring owned by the later ready subplans, and showing the call-ahead message itself.

## Verification

Run `$janissary/scripts/run.mjs check-diff` after the implementation, after the tests and after the spec update (this project has no `check:diff` npm script, and `npm run check` is never run). Concrete manual check through the test case itself: create a cart from an `a-item` priced `$4.999` and a `b-item` priced `$2.00` with stored quantities 2 and 1, then read the summary — expect only the `b-item` line at 200 cents, count 1, subtotal 200, tax 17 and total 217, with `unavailable` true; a $0.00 `a-item` line, a count of 3, or `unavailable` false shows the fix is incomplete.
