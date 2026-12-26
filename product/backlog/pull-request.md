<!-- This file is for maintaining work items tied to a pull request and lives on a pull request's own branch while that pull request is open. It should be empty on master, holding no more than this comment and the heading. Accepts Problem Items, Change Items, and Work Items; format: ai/guidelines/backlog.md. -->

# pull-request

* The "rejects an invalid candidate wholesale without writing or changing quantities" test never passes a non-object candidate, so deleting save's plain-record guard passes.
Severity: 4/10, Risk: 3/10
This misses *Covers error and empty cases*. In `src/cart.test.ts` that test's invalid candidates are all plain objects whose values have the wrong type or range, and it asserts false with storage and quantities unchanged, but no candidate is null, a string or a number even though `save()` in `src/cart.ts` first returns false when `isPlainRecord(candidate)` is false. Without that guard `save(null)` throws from `Object.entries` instead of returning false and `save(42)` sees no entries, writes `'{}'` and returns true, and both outcomes pass the whole file because no case calls `save()` that way.
A future refactor that drops the guard as unreachable under the TypeScript signature would turn a rejected candidate into a thrown error or a silently cleared stored cart for an untyped caller.


* The "gives zero count and zero amounts for an empty cart" test repeats the absent-record case already asserted in "loads absent, malformed and non-object records as an empty available cart".
Severity: 2/10, Risk: 2/10
This misses *Each case adds something*. In `src/cart.test.ts` the empty-cart test builds `createCart(catalog, createFakeStorage())` with no stored record and asserts only the zero summary, while the absent row (`{}`) of the loads-absent test builds the same cart through the same null-record path in `src/cart.ts` and already asserts quantities `{}`, unavailable false and exactly the same zero summary, so every failure of the empty-cart test is already a failure of that absent row.
The duplicated empty expectation has to be maintained in two places, so a future change to empty-cart behavior can be made in one test and missed in the other.
