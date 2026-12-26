# Pin wholesale save rejection for non-object candidates
**Complexity: 1/10** — test-only change, 0 production lines or files, 2 requirements and 3 scenarios (p=2.86)

## Goal

The "rejects an invalid candidate wholesale without writing or changing quantities" test must catch a save implementation that drops its plain-record guard. Today every invalid candidate in that test is a plain object whose values have the wrong type or range, so deleting the guard passes the whole file even though an untyped caller passing null would throw and passing a number would silently clear the stored cart.

## Requirements

1. “No candidate is null, a string or a number even though `save()` first returns false when `isPlainRecord(candidate)` is false.” A null candidate, a string candidate and a number candidate each return false, with the stored record byte-for-byte unchanged, quantities still `{ 'a-item': 2 }` and the cart not unavailable.
2. The wholesale guarantee still holds for every existing plain-object invalid candidate, including a valid entry before an invalid one, with the same false return and unchanged storage and quantities.

## Design decisions

- Extend the existing wholesale-rejection test's candidate list in `src/cart.test.ts` rather than adding a production change: `save` in `src/cart.ts` already returns false for a non-record candidate before scanning entries, so the missing coverage is in the test.
- Add one candidate of each non-object kind the entry names — null, a string and a number — each passed through the existing `as unknown as Record<string, number>[]` cast at `src/cart.test.ts:174`, so the TypeScript signature is bypassed exactly as an untyped caller would bypass it.
- Reuse the test's existing assertions for every candidate — false return, stored record unchanged, quantities unchanged and not unavailable — so new cases pin the same wholesale promise as the existing ones, and deleting the guard fails: null reaches `Object.entries` and throws, while the number sees no entries, writes `'{}'` and returns true.
- Clarify the cart spec's wholesale-rejection sentence in `product/specs/taco-menu.md`; no behavior changes.

## Preserved behavior

1. Every existing plain-object invalid candidate still returns false with storage and quantities unchanged, including valid entries before an invalid entry. The regression that must never occur is a rejected candidate writing storage or changing quantities. Representative test: “rejects an invalid candidate wholesale without writing or changing quantities” in `src/cart.test.ts`.
2. A valid save still writes the complete replacement immediately and clears with an empty record. The regression that must never occur is a valid replacement being rejected or partially written. Representative test: “writes the complete replacement immediately, removes zero entries and writes an empty record to clear” in `src/cart.test.ts`.
3. A storage write failure still returns false, marks the cart unavailable and keeps the last successfully saved quantities. The regression that must never occur is a failed write being reported as success or discarding the last saved quantities. Representative test: “reports failed change and clear, marks unavailable and keeps the last saved quantities and summary” in `src/cart.test.ts`.

## Assumptions

1. `src/cart.ts:61` `function isPlainRecord(value: unknown): value is Record<string, unknown>` returns `typeof value === 'object' && value !== null && !Array.isArray(value)` at `src/cart.ts:62`, so null, a string and a number are not plain records.
2. `src/cart.ts:117` `function save(candidate: Record<string, number>): boolean` returns false at `src/cart.ts:119` when `isPlainRecord(candidate)` is false at `src/cart.ts:118`, before `Object.entries(candidate)` at `src/cart.ts:122`, before `setItem` at `src/cart.ts:131` and before the `currentQuantities` assignment at `src/cart.ts:136`.
3. `src/cart.test.ts:157` `it('rejects an invalid candidate wholesale without writing or changing quantities'` seeds `{ 'a-item': 2 }` and its candidate list at `src/cart.test.ts:163` ends at `src/cart.test.ts:174` with the cast `as unknown as Record<string, number>[]`, so non-object values can join the list without a type error.
4. Without the guard, `Object.entries(null)` throws and `Object.entries(42)` is empty, so a number candidate would build an empty replacement, write `'{}'` at `src/cart.ts:131` and return true at `src/cart.ts:138`.

## Existing functionality

1. Reuse the candidate-loop assertions at `src/cart.test.ts:176` — false return, stored record equal to `before`, quantities `{ 'a-item': 2 }`, `unavailable` false — by adding non-object candidates to the existing `invalidCandidates` list at `src/cart.test.ts:163`.
2. Reuse the fake catalog at `src/cart.test.ts:6` `catalog` and fake storage at `src/cart.test.ts:12` `createFakeStorage`, whose `storedRecord` helper at `src/cart.test.ts:33` reads back the `jts-cart` record.

## Implementation steps

1. In `src/cart.test.ts`, add non-object candidates to the wholesale-rejection test: `null`, `42` and `'a-item'`, leaving all existing candidates and assertions unchanged. No production code changes. Build and check with `$janissary/scripts/run.mjs check-diff`.
2. In `product/specs/taco-menu.md`, add one sentence to the Cart summary subsection stating that a candidate that is not a record is likewise rejected whole, leaving the stored record and current quantities unchanged. Build and check with `$janissary/scripts/run.mjs check-diff`.

## Tests

- Requirement 1 — in `src/cart.test.ts`, the wholesale-rejection test's null, number and string candidates each return false with storage and quantities still `{ 'a-item': 2 }`; an implementation without the plain-record guard fails this case because null throws from `Object.entries` and the number writes an empty record and returns true.
- Requirement 2 — the existing plain-object candidates, including the valid-before-invalid candidates, assert the same false return with storage and quantities unchanged.
- Preserved behavior — the complete-replacement save test and the storage-failure test named above must keep passing unchanged.

## Out of scope

The other recorded pull-request backlog entry (the duplicated empty-cart expectation), any change to `save` in `src/cart.ts`, and any DOM, quantity-control or checkout-dialog wiring owned by the later ready subplans.

## Verification

Run `$janissary/scripts/run.mjs check-diff` after the test change and after the spec update (this project has no `check:diff` npm script, and `npm run check` is never run). Concrete manual check through the test case itself: seed `{ 'a-item': 2 }`, save null and save 42 — expect false each time, the stored record still `{ 'a-item': 2 }` and quantities still `{ 'a-item': 2 }`; a thrown error or a stored `'{}'` shows the plain-record guard is not pinned.
