<!-- This file is for maintaining work items tied to a pull request and lives on a pull request's own branch while that pull request is open. It should be empty on master, holding no more than this comment and the heading. Accepts Problem Items, Change Items, and Work Items; format: ai/guidelines/backlog.md. -->

# pull-request

* The cart summary double-counts an item whose catalog entry is listed twice under the same id.
Severity: 4/10, Risk: 3/10
In src/cart.ts, createCart copies entries into catalog without deduplication, collapses ids into knownIds for loading and saving quantities held as a Record keyed by id, and summary then iterates catalog and emits a line and adds quantity and line total for every entry, so two entries with id 'a-item' at '$3.00' and a stored quantity of 2 produce two lines, a count of 4, and twice the subtotal for that one stored quantity. src/cart.test.ts covers summary with distinct catalog fixtures and with the real catalog from src/tacos.ts and src/refreshments.ts, and no case passes duplicate catalog ids.
If a future wiring pass or catalog edit lists an item twice, the cart silently overstates count, subtotal, tax, and total on the strength of one stored quantity, and any checkout built on the summary charges for that quantity twice.


* A catalog price the parser cannot read is silently treated as $0.00 in cart totals.
Severity: 4/10, Risk: 3/10
In src/cart.ts, priceToCents trims the price and returns 0 when its pattern for an optional dollar sign, digits, and optional one or two decimal places does not match, and createCart stores that 0 as the entry's priceCents with no unavailable flag or other signal, so an entry priced '$4.999' or '$4.00 USD' still counts toward lines and count but contributes a $0 line total. The real catalog prices in src/tacos.ts and src/refreshments.ts are two-decimal dollar strings, src/cart.test.ts summary cases use only prices in that form, and no case passes an unparseable price.
A later price-format change then makes the affected items free in the summary and any total derived from it while their quantities still appear, understating subtotal, tax, and total with no visible failure.


* The cart interface declares quantities and unavailable as writable properties, but createCart implements them as getter-only accessors.
Severity: 3/10, Risk: 2/10
In `src/cart.ts`, the exported `Cart` interface declares `quantities: Record<string, number>` and `unavailable: boolean` as ordinary writable properties, while the object returned by `createCart` in the same file implements both with getter-only accessors and no setters, with `quantities` returning a fresh copy of the internal record on each access. `src/cart.test.ts` covers the surrounding behavior by mutating the returned snapshot object and asserting the instance is unchanged, and by reading `unavailable` across the storage-failure transitions, but no case assigns to `cart.quantities` or `cart.unavailable` or asserts a readonly contract, and at this head the only `createCart` call sites are in `src/cart.test.ts`.
If a future consumer trusts the exported `Cart` type and assigns to `quantities` or sets `unavailable`, the assignment typechecks against the interface but throws a TypeError against the getter-only runtime object in an ES module, so cart-state wiring built to the published type fails at runtime far from the type definition that promised mutability.


* The "rejects an invalid candidate wholesale without writing or changing quantities" test passes a save implementation that applies valid entries before rejecting a later invalid entry.
Severity: 5/10, Risk: 4/10
This misses *Rejects a wrong implementation*. In `src/cart.test.ts`, the test loops only single-entry invalid candidates such as `{ 'unknown-item': 1 }`, `{ 'a-item': 11 }` and `{ 'a-item': 1.5 }` and after each asserts that save returned false, storage still holds `{ 'a-item': 2 }` and quantities are unchanged, while `save()` in `src/cart.ts` currently validates every entry into a replacement before calling `setItem` or assigning `currentQuantities`. No candidate puts a valid entry before an invalid one, such as `{ 'b-item': 3, 'unknown-item': 1 }`, which the title's wholesale promise requires to return false with storage and quantities still `{ 'a-item': 2 }`, so an implementation that applies or writes each valid entry as it scans and only then rejects the invalid entry passes every case in `src/cart.test.ts`.
A partially applied rejected save would persist some entries and change quantities while reporting failure, leaving the stored cart different from the last successfully saved cart the caller believes is current.


* The "rejects an invalid candidate wholesale without writing or changing quantities" test never passes a non-object candidate, so deleting save's plain-record guard passes.
Severity: 4/10, Risk: 3/10
This misses *Covers error and empty cases*. In `src/cart.test.ts` that test's invalid candidates are all plain objects whose values have the wrong type or range, and it asserts false with storage and quantities unchanged, but no candidate is null, a string or a number even though `save()` in `src/cart.ts` first returns false when `isPlainRecord(candidate)` is false. Without that guard `save(null)` throws from `Object.entries` instead of returning false and `save(42)` sees no entries, writes `'{}'` and returns true, and both outcomes pass the whole file because no case calls `save()` that way.
A future refactor that drops the guard as unreachable under the TypeScript signature would turn a rejected candidate into a thrown error or a silently cleared stored cart for an untyped caller.


* The "gives zero count and zero amounts for an empty cart" test repeats the absent-record case already asserted in "loads absent, malformed and non-object records as an empty available cart".
Severity: 2/10, Risk: 2/10
This misses *Each case adds something*. In `src/cart.test.ts` the empty-cart test builds `createCart(catalog, createFakeStorage())` with no stored record and asserts only the zero summary, while the absent row (`{}`) of the loads-absent test builds the same cart through the same null-record path in `src/cart.ts` and already asserts quantities `{}`, unavailable false and exactly the same zero summary, so every failure of the empty-cart test is already a failure of that absent row.
The duplicated empty expectation has to be maintained in two places, so a future change to empty-cart behavior can be made in one test and missed in the other.
