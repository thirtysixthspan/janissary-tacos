<!-- This file is for maintaining work items tied to a pull request and lives on a pull request's own branch while that pull request is open. It should be empty on master, holding no more than this comment and the heading. Accepts Problem Items, Change Items, and Work Items; format: ai/guidelines/backlog.md. -->

# pull-request

* The "gives zero count and zero amounts for an empty cart" test repeats the absent-record case already asserted in "loads absent, malformed and non-object records as an empty available cart".
Severity: 2/10, Risk: 2/10
This misses *Each case adds something*. In `src/cart.test.ts` the empty-cart test builds `createCart(catalog, createFakeStorage())` with no stored record and asserts only the zero summary, while the absent row (`{}`) of the loads-absent test builds the same cart through the same null-record path in `src/cart.ts` and already asserts quantities `{}`, unavailable false and exactly the same zero summary, so every failure of the empty-cart test is already a failure of that absent row.
The duplicated empty expectation has to be maintained in two places, so a future change to empty-cart behavior can be made in one test and missed in the other.
