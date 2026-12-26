# Break the cart core and quantity-controls import cycle
**Complexity: 3/10** — ~25 added production lines, 2 existing production files edited, 5 requirements (p=4.70)

## Goal

Remove the mutual dependency between the headless cart core in `src/cart.ts` and the DOM quantity controls in `src/cart-controls.ts`. The core currently imports the stylesheet and the controls only because `setupCart` (page wiring) lives in the same file as `createCart` (headless core), while the controls import the core's `Cart` type and, since the just-landed sharing fix, its runtime `maxQuantity`. Moving the wiring out makes the dependency direction one-way — wiring imports core and controls, controls import core, core imports neither — so reusing the storage-injectable core no longer drags the stylesheet or DOM stepper module into its import graph and no future runtime import can close a cycle. The recorded backlog entry is: “The cart core imports its DOM controls and stylesheet while the controls import the core's Cart type, so setupCart's placement makes the two modules depend on each other.”

## Requirements

1. `src/cart.ts` is the headless core only: it imports neither `./cart.css` nor `./cart-controls.js` (nor any DOM wiring module), and `createCart` with catalog entries and an optional storage keeps working with fake storage and no page markup.
2. The import graph is acyclic with one direction: the page-wiring module imports the core, the controls and the stylesheet; `src/cart-controls.ts` imports only from the core (`Cart` type and `maxQuantity`); the core imports from neither the wiring module nor the controls.
3. `setupCart` keeps its exact behavior and call: same signature (`root`, `special`, `tacos`, `drinks`, `desserts`), creates one cart over the flattened catalog in page order, restores steppers, shows the call-ahead failure state when unavailable or attaches handlers otherwise, and is still called once from `src/main.ts` with the `#app` root immediately after `setupReviews`. Its defining module is the new wiring module, imported directly by `src/main.ts` with no forwarding re-export left in the core.
4. `maxQuantity` keeps a single definition in the core with value 10, shared by core load/save validation and by the controls' disabled-at-limit state and step guard, so the user-visible 0-to-10 range is unchanged.
5. The cart stylesheet is still loaded on the page through the wiring module's import chain from `src/main.ts`, so quantity-control and unavailable-message styling is unchanged.

## Design decisions

- Move `setupCart` verbatim out of `src/cart.ts` into a new `src/cart-setup.ts` wiring module that imports `createCart` and the `CartCatalogEntry` type from `./cart.js`, the stepper helpers from `./cart-controls.js`, and `./cart.css`. This breaks the cycle at its cause — `setupCart`'s placement — rather than inside the controls, and gives each file one responsibility: core state, DOM steppers, page wiring.
- Leave `createCart`, the `Cart`/`CartSummary`/`CartLine`/`CartStorage`/`CartCatalogEntry` types, `storageKey` and `maxQuantity` defined in `src/cart.ts` untouched, and leave `src/cart-controls.ts` untouched: its existing import of `Cart` and `maxQuantity` from `./cart.js` becomes a harmless one-way edge once the core no longer imports it back. No shared-contract leaf module and no re-export are needed.
- Update the single `setupCart` importer, `src/main.ts`, to import it from `./cart-setup.js`, keeping the `.js` extension relative imports in `src/` carry and keeping the call site's arguments and position unchanged. Per the import conventions, each symbol is imported from the file that defines it and no forwarding re-export is left behind, so `setupCart` is no longer exported from `./cart.js`.
- Preserve `maxQuantity` at 10 and every disabled, guard, focus, restore and failure behavior exactly as-is, since this is a module-placement refactor, not a limit or behavior change; no spec wording about the 0-to-10 range needs to change.

## Preserved behavior

1. Loading keeps entries at the maximum and skips an entry one above it individually, and saving rejects a candidate one above the maximum whole without writing or marking the cart unavailable. The regression that must never occur is the moved wiring altering core validation through the shared limit. Representative test: “keeps valid entries including boundaries and skips each invalid entry individually” in `src/cart.test.ts`.
2. Stepping a quantity saves immediately, removes the saved selection at zero and stops at both limits, with increase disabled at the maximum and focus moving to the sibling button. The regression that must never occur is a stepper that no longer restores, attaches or stops at the shared maximum after the move. Representative test: “requirements 2 and 3: saves immediately, removes at zero and stops at both limits” in `src/cart.test.ts`.
3. Restoring a saved quantity at the maximum shows increase disabled without moving focus, and rejected saved entries show zero. The regression that must never occur is load-time restore changing because `setupCart` changed modules. Representative test: “requirement 4: restores valid saved quantities and shows rejected entries as zero” in `src/cart.test.ts`.
4. On a load or write storage failure every stepper is disabled and the single call-ahead message appears, keeping last saved counts. The regression that must never occur is the failure path being lost or reordered in the moved wiring. Representative test: “requirement 6: keeps the last saved quantity and focuses the message on a write failure” in `src/cart.test.ts`.
5. The core reload round-trip through fake storage (save in one instance, restore in a new instance, changed catalog price re-derives totals) must continue with no page markup. The regression that must never occur is headless use again requiring the DOM or stylesheet. Representative test: “restores saved quantities in a new instance and stores only id-to-quantity entries” in `src/cart.test.ts`.

## Assumptions

1. `src/cart.ts:1` `import './cart.css'` is the only stylesheet import in the core file and moves with the wiring.
2. `src/cart.ts:2` imports `attachQuantityStepperHandlers`, `collectQuantitySteppers`, `failQuantityControls` and `restoreQuantitySteppers` from `./cart-controls.js` solely for `setupCart`.
3. `src/cart.ts:43` `export const maxQuantity = 10` is the single definition shared by `isValidQuantity` and by the controls.
4. `src/cart.ts:189` `export function setupCart(` is the only page-wiring function in the core file, and its body from line 189 to the end of the file is the code that moves.
5. `src/cart-controls.ts:1` `import { maxQuantity, type Cart } from './cart.js'` is the controls' only import and stays valid once the core stops importing the controls.
6. `src/main.ts:6` `import { setupCart } from './cart.js'` is the only `setupCart` import, and `src/main.ts:103` is its only call site.
7. `src/cart.test.ts:2` imports `createCart` and `maxQuantity` from `./cart.js`, and its page cases reach the wiring only through `src/main.js`.

## Existing functionality

1. Reuse `createCart` at `src/cart.ts:73` unchanged as the headless core the wiring module calls with the flattened catalog.
2. Reuse the stepper helpers in `src/cart-controls.ts` (`collectQuantitySteppers`, `restoreQuantitySteppers`, `failQuantityControls`, `attachQuantityStepperHandlers`) unchanged from the moved `setupCart`.
3. Reuse the page entry pattern at `src/main.ts:102` `setupReviews(...)` immediately before the `setupCart` call, whose position and arguments stay unchanged.

## Implementation steps

1. In `src/cart.ts`, delete the `./cart.css` import, the `./cart-controls.js` import block and the `setupCart` function (from its export to the end of the file), leaving the core with no imports and every other line unchanged. Build and check with `$janissary/scripts/run.mjs check-diff`.
2. Create `src/cart-setup.ts` containing the moved `setupCart` verbatim, importing `./cart.css`, `createCart` and the `CartCatalogEntry` type from `./cart.js`, and the four stepper helpers from `./cart-controls.js`, with `.js` extensions. Build and check with `$janissary/scripts/run.mjs check-diff`.
3. In `src/main.ts`, change only the `setupCart` import source to `./cart-setup.js`, leaving the call and every other line unchanged. Build and check with `$janissary/scripts/run.mjs check-diff`.
4. No spec or help update: `product/specs/taco-menu.md` Quantities already states the 0-to-10 range and failure behavior this refactor preserves, and no `help/` page describes a changed command, flag or key binding. Confirm by reading the spec section and building and checking with `$janissary/scripts/run.mjs check-diff`.

## Tests

- Requirement 1 — the existing core cases in `src/cart.test.ts` (reload round-trip, validation, save rejection, summary, failures and tabs) keep importing `createCart` from `./cart.js` with fake storage and no page markup, and must all pass unchanged.
- Requirement 2 — verified by reading the import lines of `src/cart.ts`, `src/cart-controls.ts`, `src/cart-setup.ts` and `src/main.ts` after the move: core imports neither wiring nor controls, controls import only the core, wiring imports core, controls and stylesheet; a remaining core-to-controls or core-to-wiring edge, or any cycle, shows the fix is incomplete.
- Requirement 3 — the existing page cases in `src/cart.test.ts` that build the page through `src/main.js` (“requirements 2 and 3”, “requirement 4” restore, and both “requirement 6” failure cases) must pass unchanged, proving the moved `setupCart` restores, attaches and fails exactly as before.
- Requirement 4 — “keeps valid entries including boundaries” loads the maximum and one above it, “rejects an invalid candidate wholesale” saves one above the maximum, and “requirements 2 and 3” steps to the maximum, all through the single shared `maxQuantity` in `src/cart.ts`.
- Requirement 5 — the same page cases run with the stylesheet in the import chain through `src/main.ts` to `src/cart-setup.ts`; no markup or style assertion changes, and the page cases passing with quantity controls styled by `src/cart.css` (checked in the running page) shows the stylesheet still loads.

## Out of scope

Any change to cart validation, totals, storage format, the maximum's value, stepper disabled/focus/failure behavior, page markup or styling, the later checkout dialog work in `product/plans/ready/menu-checkout-cart-4-checkout-dialog.md`, and any change to `src/cart-controls.ts` or to the tests' expectations.

## Verification

Run `$janissary/scripts/run.mjs check-diff` after each implementation step and after confirming no spec or help change is needed (`npm run check` is never run). Then read the import lines of the four touched or new source files to confirm the one-way direction (wiring → core and controls, controls → core, core → neither) with no `setupCart` export remaining in `src/cart.ts`. In the running page, step one item to ten: the count shows the maximum, increase is disabled, decrease is enabled and focus is on decrease, and one more increase click changes neither count nor stored record; reload and confirm the selection returns. A cycle in the imports, a missing style, or a stepper that no longer restores or stops at ten shows the fix is incomplete.
