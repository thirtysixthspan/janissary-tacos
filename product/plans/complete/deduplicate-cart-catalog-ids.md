# Prevent the cart summary from double-counting a duplicated catalog id
**Complexity: 2/10** — ~12 added lines, 1 file, 3 requirements and 3 scenarios (p=3.92)

## Goal

A catalog passed to the cart that lists the same item id twice must not count that item's single stored quantity twice. The cart summary is the source later checkout wiring will charge from, so one stored quantity must produce one line and one contribution to the count and money totals.

## Requirements

1. “The cart summary double-counts an item whose catalog entry is listed twice under the same id.” When the catalog given to `createCart` lists the same id twice and that id has a positive stored quantity, the summary contains exactly one line for that id.
2. For that id, the summary count, subtotal, tax and total include the stored quantity and its line total exactly once.
3. When duplicated entries for an id carry different names or prices, the first entry in catalog order supplies the line name and price, and the line keeps that first entry's position relative to distinct entries.

## Design decisions

- Deduplicate the catalog inside `createCart` at construction, keeping the first occurrence of each id in the order entries were passed in, rather than tracking seen ids only inside `summary`. Quantities and known-id checks are already keyed by id, so a single deduplicated catalog keeps loading, saving and summary consistent by construction.
- Keep the first occurrence when duplicates differ. Page order gives the first listing its position and its name and price, and later duplicates are ignored instead of being merged, rejected or allowed to override.
- Do not change the exported `Cart`, `CartSummary` or storage contracts, and do not add quantities from duplicate entries together: storage holds one quantity per id, so there is nothing to merge.

## Preserved behavior

1. With distinct catalog ids, summary lines still follow catalog page order regardless of stored key order, and the count still includes every unit of every selected quantity. The regression that must never occur is dropping or reordering a distinct item. Representative test: “derives lines in catalog page order regardless of stored key order, counting duplicates” in `src/cart.test.ts`.
2. The real catalog entries still load and summarize in page order, ignoring extra entry fields. The regression that must never occur is a distinct real item disappearing from the summary. Representative test: “accepts the real catalog entries in page order, ignoring extra entry fields” in `src/cart.test.ts`.
3. Loading and saving by id are unchanged for a duplicate-free catalog. The regression that must never occur is a saved quantity round-trip breaking. Representative test: “restores saved quantities in a new instance and stores only id-to-quantity entries” in `src/cart.test.ts`.

## Assumptions

1. `src/cart.ts:69` `const catalog = entries.map((entry) => ({` copies every passed entry into the catalog with no deduplication.
2. `src/cart.ts:74` `const knownIds = new Set(catalog.map((entry) => entry.id))` already collapses ids for loading and saving, so duplicate entries are known once for those paths.
3. `src/cart.ts:77` `let currentQuantities: Record<string, number> = {}` holds one quantity per id.
4. `src/cart.ts:130` `for (const entry of catalog) {` makes `summary` emit a line and add count and money for every catalog entry, including a repeated id.

## Existing functionality

1. Reuse the id-keyed catalog model already built at `src/cart.ts:69` `catalog` and `src/cart.ts:74` `knownIds`; deduplication belongs where that catalog is constructed so all three consumers share it.
2. Reuse the summary walk at `src/cart.ts:130` `summary` unchanged, including its page-order lines and once-rounded tax, pinned by “derives lines in catalog page order regardless of stored key order, counting duplicates” in `src/cart.test.ts:196`.
3. Reuse the fake catalog and fake storage fixtures at `src/cart.test.ts:6` `catalog` and `src/cart.test.ts:12` `createFakeStorage` for the regression tests.

## Implementation steps

1. In `src/cart.ts`, change `createCart` to build its internal catalog keeping only the first entry for each id, preserving passed-in order and each kept entry's name and derived price in cents, and derive `knownIds` from that deduplicated catalog as now. The `summary` walk itself needs no seen-id tracking. Build and check with `$janissary/scripts/run.mjs check-diff`.
2. In `src/cart.test.ts`, add regression cases beside the existing summary cases: a duplicated `$3.00` `a-item` with stored quantity 2 yields one line (quantity 2, line total 600) with count 2 and totals derived once (subtotal 600, tax 50, total 650); a duplicated id whose later entry has a different name and price still uses the first entry's name and price; and a duplicated id among distinct entries keeps the first position while distinct siblings still appear once each. Build and check with `$janissary/scripts/run.mjs check-diff`.
3. Update `product/specs/taco-menu.md` with a short Cart summary subsection stating that each selected item is listed once with its quantity counted once toward the cart totals. Build and check with `$janissary/scripts/run.mjs check-diff`.

## Tests

- Requirement 1 — in `src/cart.test.ts`, a cart created with two `a-item` entries at `$3.00` and a stored quantity of 2 returns exactly one `a-item` line; this case fails before the fix with two lines.
- Requirement 2 — the same case asserts count 2, subtotal 600, tax 50 and total 650, not double those amounts.
- Requirement 3 — a duplicated id whose second entry differs in name and price keeps the first entry's name and price at the first entry's position among distinct entries.
- Preserved behavior — the existing page-order, real-catalog and reload round-trip tests named above must keep passing unchanged.

## Out of scope

The other recorded pull-request backlog entries (unparseable prices, the writable `Cart` interface properties, and the named test-quality gaps), any change to the real catalog data in `src/tacos.ts` or `src/refreshments.ts`, rejecting or throwing on a duplicated id instead of ignoring later duplicates, and the quantity-control and checkout-dialog wiring owned by the later ready subplans.

## Verification

Run `$janissary/scripts/run.mjs check-diff` after the implementation, after the tests and after the spec update (this project has no `check:diff` npm script, and `npm run check` is never run). Concrete manual check through the test case itself: create a cart with the `a-item` catalog entry listed twice at `$3.00` and a stored quantity of 2, then read the summary — expect one line of quantity 2 and 600 cents, count 2, subtotal 600, tax 50 and total 650; two `a-item` lines or a count of 4 shows the fix is incomplete.
