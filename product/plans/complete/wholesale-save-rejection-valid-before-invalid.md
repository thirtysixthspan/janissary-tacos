# Pin wholesale save rejection when a valid entry precedes an invalid one
**Complexity: 1/10** — test-only change, 0 production lines or files, 2 requirements and 3 scenarios (p=2.86)

## Goal

The "rejects an invalid candidate wholesale without writing or changing quantities" test must catch a save implementation that applies valid entries as it scans and only then rejects a later invalid entry. Today every invalid candidate in that test is a single entry, so such a partially applying implementation passes despite persisting some entries and changing quantities while reporting failure.

## Requirements

1. “No candidate puts a valid entry before an invalid one, such as `{ 'b-item': 3, 'unknown-item': 1 }`, which the title's wholesale promise requires to return false with storage and quantities still `{ 'a-item': 2 }`.” A candidate with a valid entry before an unknown id returns false, with the stored record byte-for-byte unchanged and quantities still `{ 'a-item': 2 }`.
2. The same wholesale guarantee holds when the entries after a valid entry have an invalid quantity, covering an oversized quantity and a fractional quantity after a valid entry.

## Design decisions

- Extend the existing wholesale-rejection test's candidate list in `src/cart.test.ts` rather than adding a production change: `save` in `src/cart.ts` already validates every entry into a replacement before calling `setItem` or assigning `currentQuantities`, so the missing coverage is in the test.
- Put the valid entry first in each new candidate so entry order fails a per-entry-applying implementation: it would write or assign the valid entry before reaching the invalid one.
- Reuse the test's existing assertions for every candidate — false return, stored record unchanged, quantities unchanged and not unavailable — so new cases pin the same wholesale promise as the existing ones.
- Clarify the cart spec's wholesale-rejection sentence in `product/specs/taco-menu.md`; no behavior changes.

## Preserved behavior

1. Every existing single-entry invalid candidate still returns false with storage and quantities unchanged. The regression that must never occur is a rejected candidate writing storage or changing quantities. Representative test: “rejects an invalid candidate wholesale without writing or changing quantities” in `src/cart.test.ts`.
2. A valid save still writes the complete replacement immediately and clears with an empty record. The regression that must never occur is a valid replacement being rejected or partially written. Representative test: “writes the complete replacement immediately, removes zero entries and writes an empty record to clear” in `src/cart.test.ts`.
3. A storage write failure still returns false, marks the cart unavailable and keeps the last successfully saved quantities. The regression that must never occur is a failed write being reported as success or discarding the last saved quantities. Representative test: “reports failed change and clear, marks unavailable and keeps the last saved quantities and summary” in `src/cart.test.ts`.

## Assumptions

1. `src/cart.ts:117` `function save(candidate: Record<string, number>): boolean` builds a `replacement` object at `src/cart.ts:121` and returns false at `src/cart.ts:124` before `setItem` at `src/cart.ts:131` or the `currentQuantities` assignment at `src/cart.ts:136`.
2. `src/cart.test.ts:157` `it('rejects an invalid candidate wholesale without writing or changing quantities'` seeds `{ 'a-item': 2 }` and asserts the stored record is `before` and quantities are `{ 'a-item': 2 }` for each candidate at `src/cart.test.ts:173`.
3. `src/cart.test.ts:9` `b-item` is a known catalog id with an integer range that accepts quantity 3, so `{ 'b-item': 3, ... }` places a genuinely valid entry before the invalid entry. String-key insertion order in these object literals is preserved, so `b-item` is scanned first.

## Existing functionality

1. Reuse the candidate-loop assertions at `src/cart.test.ts:173` — false return, stored record equal to `before`, quantities `{ 'a-item': 2 }`, `unavailable` false — by adding mixed-order candidates to the existing `invalidCandidates` list at `src/cart.test.ts:163`.
2. Reuse the fake catalog at `src/cart.test.ts:6` `catalog` and fake storage at `src/cart.test.ts:12` `createFakeStorage`, whose `storedRecord` helper at `src/cart.test.ts:33` reads back the `jts-cart` record.

## Implementation steps

1. In `src/cart.test.ts`, add valid-before-invalid candidates to the wholesale-rejection test: `{ 'b-item': 3, 'unknown-item': 1 }`, `{ 'b-item': 3, 'a-item': 11 }` and `{ 'b-item': 3, 'a-item': 1.5 }`, leaving all existing candidates and assertions unchanged. No production code changes. Build and check with `$janissary/scripts/run.mjs check-diff`.
2. In `product/specs/taco-menu.md`, add one sentence to the Cart summary subsection stating that a saved replacement containing an unknown item or an invalid quantity is rejected whole, leaving the stored record and current quantities unchanged. Build and check with `$janissary/scripts/run.mjs check-diff`.

## Tests

- Requirement 1 — in `src/cart.test.ts`, the wholesale-rejection test's `{ 'b-item': 3, 'unknown-item': 1 }` candidate returns false with storage and quantities still `{ 'a-item': 2 }`; a per-entry-applying implementation fails this case because it persists `b-item` before rejecting.
- Requirement 2 — the oversight cases with `a-item` at 11 and at 1.5 after a valid `b-item` entry assert the same false return with storage and quantities unchanged.
- Preserved behavior — the existing single-entry invalid candidates, the complete-replacement save test and the storage-failure test named above must keep passing unchanged.

## Out of scope

The other recorded pull-request backlog entries (including non-object candidates and the duplicated empty-cart expectation), any change to `save` in `src/cart.ts`, and any DOM, quantity-control or checkout-dialog wiring owned by the later ready subplans.

## Verification

Run `$janissary/scripts/run.mjs check-diff` after the test change and after the spec update (this project has no `check:diff` npm script, and `npm run check` is never run). Concrete manual check through the test case itself: seed `{ 'a-item': 2 }`, save `{ 'b-item': 3, 'unknown-item': 1 }` — expect false, the stored record still `{ 'a-item': 2 }` and quantities still `{ 'a-item': 2 }`; a stored `b-item` entry or changed quantities shows the wholesale promise is not pinned.
