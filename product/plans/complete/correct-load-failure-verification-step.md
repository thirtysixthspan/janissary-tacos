# Correct the storage read failure verification step
**Complexity: 1/10** — 0 production lines or files, 3 requirements and 2 scenarios (p=2.96)

## Goal

The pull request description’s “How to verify” edge case 10 tells a verifier to replace `Storage.prototype.getItem` with a throwing function in the loaded page’s console and then reload, but a browser reload clears that prototype replacement, so the reloaded page reads storage normally and the expected load-failure state never appears. Correcting that step to install the throwing replacement before the app loads — as the named automated tests already do — makes the manual verification reproduce the load failure it claims to check, without changing any cart behavior.

## Requirements

1. Edge case 10’s “Do” step no longer instructs a console-then-reload sequence in a loaded page; it states that such a replacement does not survive a reload and instead installs the throwing `Storage.prototype.getItem` replacement before the app loads, either through the named tests’ spy installed before `loadPage()` in the same realm or, in a real browser, through a document-start/init script that runs on every navigation before the app loads, followed by a load or reload.
2. Edge case 10’s expected load-failure state is unchanged: every quantity button disabled at `0`, exactly one “Cart unavailable. Please call ahead to order.” message as the first element inside `main` without receiving focus, the cart icon hidden so no dialog can newly open, and the review buttons remaining enabled.
3. No production code, test, spec, or help behavior changes: the correction touches only the pull request description’s edge-case-10 “Do” paragraphs, the completed fix plan, and removal of the resolved backlog entry, preserving the pull request title and every other description paragraph exactly.

## Design decisions

- Correct only the “Do” line of edge case 10 in the “How to verify” section, after the fix commit is pushed, because the flaw is in the verification instruction rather than in the load-failure code paths, which already produce the expected state when `getItem` throws during load.
- Name the two already-cited tests as the primary reproducible verification, because they install the throwing spy before `loadPage()` in the same jsdom realm and therefore do not depend on a prototype replacement surviving a real browser reload.
- Offer a document-start/init script as the browser equivalent, because such a script runs before the app’s module on every navigation, unlike a console replacement made after the page has loaded.
- Make no spec change, because `product/specs/taco-menu.md` already states the zero-count, disabled-control, no-focus-move load-failure behavior, and make no canonical plan change, because the Verification section of `product/plans/complete/menu-checkout-cart.md` contains no console-then-reload step to correct.

## Preserved behavior

1. On a load failure every quantity stepper is disabled at zero, exactly one call-ahead message is first inside `main` without receiving focus, the cart icon is hidden, and review buttons stay enabled. The regression that must never occur is the description correction weakening or altering that expected state. Representative tests: “requirement 6: disables every stepper and shows the call-ahead message on a load failure” and “checkout requirement 10: a load failure replaces the icon with one page message and the dialog cannot newly open” in `src/cart.test.ts`.
2. A failure during a later quantity change keeps the last successfully saved quantity, disables every stepper, focuses the single page message, and hides the cart icon. The regression that must never occur is edge case 10’s correction bleeding into the working console steps for write failures, which need no reload. Representative test: “requirement 6: keeps the last saved quantity and focuses the message on a write failure” in `src/cart.test.ts`.
3. A failed Cancel inside the dialog keeps the dialog open with the call-ahead message and Close focused, and dismissal returns focus to the single page message. The regression that must never occur is any change to the dialog failure verification or behavior while correcting the load step. Representative test: “checkout requirements 8 and 9: a failed Cancel stays open on Close and Close dismisses to the page message” in `src/cart.test.ts`.

## Assumptions

1. `src/cart.ts:97` `activeStorage.getItem(storageKey)` is the load read inside `createCart`, and `src/cart.ts:113` catches a throwing read by leaving quantities empty and setting `unavailable = true`, so a `getItem` that throws during load produces the expected state.
2. `src/cart-setup.ts:23` `if (cart.unavailable)` takes the load-failure setup path calling `failQuantityControls(root, steppers, false)`, so no focus moves to the message on a load failure.
3. `src/cart.test.ts:749` installs `vi.spyOn(Storage.prototype, 'getItem')` throwing before `await loadPage()` at `src/cart.test.ts:752`, and `src/cart.test.ts:1029` does the same before `loadPage()` at `src/cart.test.ts:1032`, so both cited tests cover the behavior without a browser reload.
4. `product/specs/taco-menu.md:27` already states that on a load failure controls are disabled, counts are zero, no focus moves, and the call-ahead message appears at the top of the menu, so no spec edit is needed.
5. `product/plans/complete/menu-checkout-cart.md:116` Verification contains no `Storage.prototype.getItem` console-then-reload instruction, so no canonical plan edit is needed for this entry.

## Existing functionality

1. Reuse the load path in `createCart` at `src/cart.ts:96`, whose try/catch around `activeStorage.getItem(storageKey)` marks the cart unavailable with empty quantities when the read throws; the corrected step targets this timing, not new code.
2. Reuse the unavailable setup path in `setupCart` at `src/cart-setup.ts:23` and the single page message from `ensureCartUnavailableMessage` at `src/cart-controls.ts:37`, which together produce the unchanged expected state.
3. Reuse the spy-before-load pattern in `src/cart.test.ts:748` and `src/cart.test.ts:1027`, installing the throwing `Storage.prototype.getItem` spy before `loadPage()` in the same realm — the timing the corrected “Do” step must describe.

## Implementation steps

1. Write this plan to `./product/plans/draft/correct-load-failure-verification-step.md`, rate its complexity, and move it plainly with `mv` to `./product/plans/ready/correct-load-failure-verification-step.md`. Build and check with `$janissary/scripts/run.mjs check-diff`.
2. Confirm by reading `src/cart.ts`, `src/cart-setup.ts`, `src/cart-controls.ts`, and the two cited cases in `src/cart.test.ts` that the load-failure behavior already matches edge case 10’s expectation when `getItem` throws during load, so no production or test change is made. Build and check with `$janissary/scripts/run.mjs check-diff`.
3. Read `product/specs/taco-menu.md` and the Verification section of `product/plans/complete/menu-checkout-cart.md` and confirm neither contains the flawed console-then-reload instruction, so no spec or canonical plan edit is made. Build and check with `$janissary/scripts/run.mjs check-diff`.
4. Move this plan plainly with `mv` from `./product/plans/ready/` to `./product/plans/complete/`, remove the sole resolved entry whole from `product/backlog/pull-request.md`, and restore that file to its exact comment-and-heading skeleton because no entries remain. Build and check with `$janissary/scripts/run.mjs check-diff`.
5. Commit the plan and backlog removal with a conventional commit subject and body through `$janissary/scripts/run.mjs pr-commit`, push the existing head branch with `git push`, and only after the push succeeds apply the description correction with `gh pr edit` using a body file, replacing only edge case 10’s “Do” paragraph and preserving the title and every other paragraph exactly. Build and check with `$janissary/scripts/run.mjs check-diff` before committing.

## UI design

1. The load-failure presentation is unchanged: all quantity buttons disabled at `0`, exactly one “Cart unavailable. Please call ahead to order.” message first inside `main` without focus, the cart icon hidden, and review buttons enabled.
2. The later-failure presentations are unchanged: a write failure keeps the last saved quantity and focuses the single page message, and a failed Cancel keeps the dialog open with Close focused before dismissal returns focus to the page message.

## Tests

This is a documentation-only correction with no code changes, so no new automated tests are added and the existing suite is verified by reading the cited cases: “requirement 6: disables every stepper and shows the call-ahead message on a load failure” at `src/cart.test.ts:748`, which spies on `Storage.prototype.getItem` before `loadPage()`, and “checkout requirement 10: a load failure replaces the icon with one page message and the dialog cannot newly open” at `src/cart.test.ts:1027`, which does the same and asserts the hidden icon. Requirement 1 is covered by those two cases’ install-before-load timing, requirement 2 by their existing disabled-at-zero, single-message, first-in-`main` and icon-hidden assertions, and requirement 3 by the untouched write-failure and failed-Cancel cases that must keep passing under `check-diff`.

## Out of scope

Any other backlog entry on this branch, any production storage-handling change, any new test, any edit to the completed canonical `menu-checkout-cart` plan or to `product/specs/taco-menu.md`, any help or `documentation/user-documentation/` or `documentation/developer-documentation/` change — user and developer documentation is owned by `update-documentation.md`, not by a feature PR or plan — and any change to the pull request title or to description paragraphs other than edge case 10’s “Do” step.

## Verification

Run `$janissary/scripts/run.mjs check-diff` after each implementation step (`npm run check` is never run). Concrete manual check: read the corrected edge case 10 in the pull request description and confirm it no longer tells a verifier to replace `Storage.prototype.getItem` in a loaded page’s console and then reload, and that it instead installs the throwing replacement before the app loads through the named tests’ spy before `loadPage()` or a document-start/init script. Confirm the expected paragraph is unchanged, the title and all other paragraphs are byte-for-byte preserved, and a verifier following the old console-then-reload sequence would now be told it cannot work — a description that still instructs console-then-reload shows the fix is incomplete.
