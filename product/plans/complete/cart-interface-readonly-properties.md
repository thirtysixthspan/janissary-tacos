# Make the cart's read-only state declare itself readonly
**Complexity: 2/10** — 2 added lines, 1 file, 4 requirements and 3 scenarios (p=3.76)

## Goal

The exported `Cart` type must tell the truth about the object `createCart` returns. Today a future consumer that trusts the type can assign to `quantities` or `unavailable`, pass typechecking, and then throw a `TypeError` at runtime against the getter-only accessors. Declaring those two properties readonly at the type level makes the published contract match the runtime object, so cart-state wiring built to the type fails (or rather, is refused) at compile time instead of far from the definition that promised mutability.

## Requirements

1. “The cart interface declares quantities and unavailable as writable properties, but createCart implements them as getter-only accessors.” The exported `Cart` interface declares `quantities` and `unavailable` as readonly properties, so assigning to either `cart.quantities` or `cart.unavailable` through the interface is a type error.
2. Reading `quantities` and `unavailable` through the readonly interface keeps returning exactly what they return today: a fresh copy of the current quantities record on each access, and the storage-failure (or unreadable-price) unavailable flag, so every existing caller and test that only reads them is unaffected.
3. Mutating the object returned by reading `quantities` still cannot mutate the cart instance, because that snapshot is a copy; the readonly change is to the property binding on the cart, not a deep freeze of the snapshot record.
4. Changing quantities stays possible only through `save`, and the unavailable flag stays derived from storage and catalog state; no setter is added that would need its own validation or persistence rules.

## Design decisions

- Declare `readonly` on the two interface properties rather than adding setters to the returned object (Assumption 1, Assumption 2): the getters are the real contract — `quantities` returns a defensive copy and `unavailable` combines the storage flag with the unreadable-price state — so a setter promise would either lie again or invent new semantics for bypassing `save`.
- Keep the property types themselves unchanged (`Record<string, number>` and `boolean`): the snapshot record remains an ordinary mutable copy a caller may annotate locally, as the existing snapshot test does, and deep-readonly typing would break that preserved behavior for no runtime gain.
- Change no runtime code in `createCart`, `save` or `summary`: the fix is confined to the interface declaration and to tests that pin the type contract, so loading, saving, summary money and storage-failure transitions are preserved by construction.

## Preserved behavior

1. Reading `quantities` returns a snapshot that cannot mutate the instance. The regression that must never occur is a caller scribbling on the returned record and changing the cart's quantities or summary. Representative test: “returns a quantities snapshot that cannot mutate the instance” in `src/cart.test.ts`.
2. `unavailable` reports storage get/set failures and clears after a later successful save. The regression that must never occur is a successful save leaving a recovered cart unavailable, or a failed save clearing the flag. Representative test: “reports failed change and clear, marks unavailable and keeps the last saved quantities and summary” in `src/cart.test.ts`.
3. Loading and saving round-trip quantities through storage unchanged for a duplicate-free catalog. The regression that must never occur is a saved quantity failing to reload. Representative test: “restores saved quantities in a new instance and stores only id-to-quantity entries” in `src/cart.test.ts`.

## Assumptions

1. `src/cart.ts:27` `export interface Cart` declares `quantities: Record<string, number>` and `unavailable: boolean` as ordinary writable properties at lines 28–29.
2. `src/cart.ts:170` `get quantities()` returns `{ ...currentQuantities }` and `src/cart.ts:173` `get unavailable()` returns `unavailable || hasUnreadablePrice`, with no setters, in the object `createCart` returns.
3. `src/cart.test.ts` reads `cart.quantities` and `cart.unavailable` throughout but never assigns to either property on a `Cart`, and the only `createCart` call sites are in that test file, so making the properties readonly breaks no existing caller.

## Existing functionality

1. Reuse the getter implementations at `src/cart.ts:170` `get quantities` and `src/cart.ts:173` `get unavailable` unchanged; only their interface declaration gains the readonly modifier.
2. Reuse the snapshot-copy behavior pinned at `src/cart.test.ts:181` “returns a quantities snapshot that cannot mutate the instance”, including that callers may write into the returned copy.
3. Reuse the fake catalog and fake storage fixtures at `src/cart.test.ts:6` `catalog` and `src/cart.test.ts:12` `createFakeStorage` for the new contract test.

## Implementation steps

1. In `src/cart.ts`, add `readonly` to the `quantities` and `unavailable` members of the exported `Cart` interface, leaving their types, the method signatures, and every runtime getter and function unchanged. Build and check with `$janissary/scripts/run.mjs check-diff`.
2. In `src/cart.test.ts`, add a contract case beside the snapshot case: a `Cart`-typed assignment to `quantities` and to `unavailable` is suppressed with `@ts-expect-error` (so the typechecker fails the suite if the properties ever become writable again, because the directive would be unused), and direct assignment through a widened view throws a `TypeError` in strict-mode modules while the cart's reads stay unchanged. Build and check with `$janissary/scripts/run.mjs check-diff`.
3. Update the Cart summary subsection of `product/specs/taco-menu.md` with a short sentence stating that the cart's quantities and unavailable status are read from the cart and quantities change only by saving a replacement. Build and check with `$janissary/scripts/run.mjs check-diff`.

## Tests

- Requirement 1 — in `src/cart.test.ts`, assignments `cart.quantities = {}` and `cart.unavailable = false` on a `Cart`-typed value carry `@ts-expect-error`; before the fix the typechecker rejects the directives as unused, and after the fix it accepts them precisely because the properties are readonly.
- Requirement 1 (runtime side) — the same case asserts that assigning through a widened view throws, and that `cart.quantities` and `cart.unavailable` still read the saved state afterwards.
- Requirement 3 — the existing “returns a quantities snapshot that cannot mutate the instance” test keeps passing, including writing into the returned snapshot copy.
- Requirement 4 — the existing save and storage-failure tests keep passing unchanged, showing quantities still change only through `save`.
- Preserved behavior — the existing snapshot, storage-failure and reload round-trip tests named above must keep passing unchanged.

## Out of scope

The other recorded pull-request backlog entries (the named test-quality gaps), adding setters or any other runtime change to `createCart`, deep-readonly typing of the quantities snapshot record, and the quantity-control and checkout-dialog wiring owned by the later ready subplans.

## Verification

Run `$janissary/scripts/run.mjs check-diff` after the implementation, after the tests and after the spec update (this project has no `check:diff` npm script, and `npm run check` is never run). Concrete manual check through the typechecker and the test case itself: with the fix reverted, the new `@ts-expect-error` directives are unused and the check fails; with the fix in place, save `{ 'a-item': 2 }`, then read the cart — expect `quantities` `{ 'a-item': 2 }` and `unavailable` false, an assignment to either property to be a type error, and writing into a read snapshot to leave the cart unchanged; a passing check while both properties are still writable shows the fix is incomplete.
