<!-- This file is for maintaining work items tied to a pull request and lives on a pull request's own branch while that pull request is open. It should be empty on master, holding no more than this comment and the heading. Accepts Problem Items, Change Items, and Work Items; format: ai/guidelines/backlog.md. -->

# pull-request

* The cart button's accessible name says "1 items" when exactly one item is selected.
Severity: 2/10, Risk: 2/10
updateCartIcon in src/cart-dialog.ts sets the fixed cart button's aria-label to the template 'Checkout cart, {count} items' for every count, so a single selected item (for example one restored saved quantity at page load, or one stepper click before opening the dialog) makes the name screen readers announce for that button "Checkout cart, 1 items", while the visible badge next to the aria-hidden cart icon correctly shows only the number 1. src/cart.test.ts asserts this label only for 0 items on an empty cart and for 3 items after three stepper clicks, and no case asserts it with a count of exactly one.
A screen-reader user tabbing to the checkout button hears an ungrammatical count that sighted users never see, which undermines trust in the label at the exact moment they are checking how much they have selected before opening the dialog.


* The call-ahead failure message is defined separately for the page and dialog presentations, duplicating its wording and styling.
Severity: 2/10, Risk: 2/10
In `src/cart-controls.ts`, `ensureCartUnavailableMessage` creates the page message and sets its text to 'Cart unavailable. Please call ahead to order.', while the `cartSection` markup in `src/cart-dialog.ts` hardcodes that same sentence in the separate `.cart-dialog-unavailable` element. In `src/cart.css`, the new `.cart-dialog-unavailable` rule repeats the existing `.cart-unavailable` rule's padding, border-radius, background, color and font-weight declarations, adding only a top margin. `src/cart.test.ts` covers the area by asserting that same literal text on the page message in the load and write failure cases and on the dialog message in the failed Cancel case, but no production definition is shared between the two presentations.
A wording or styling change to the failure message must now be made in both modules and both CSS rules; missing one leaves the page and the dialog showing different copy or different styling for the same failure, to be caught only when the affected surface's own test is next updated.


* The dialog's tax label hardcodes the tax rate instead of deriving it from the cart core's calculation.
Severity: 3/10, Risk: 2/10
The `cartSection` totals row in `src/cart-dialog.ts` hardcodes the label 'Sample tax (8.25%)', while `summary` in `src/cart.ts` computes `taxCents` from inline arithmetic, `Math.floor((subtotalCents * 825 + 5000) / 10000)`, with no named or exported rate for the label to derive from. `src/cart.test.ts` pins the two sides separately in the dialog listing case, asserting the 'Sample tax (8.25%)' label text alongside the $15.50 subtotal, $1.28 tax and $16.78 total amounts, and the core summary cases pin tax amounts without any label, so the rate is maintained once as a number in the formula and again as text in the markup.
If the core tax rate is changed, the dialog keeps labelling the tax 8.25% while totals are computed at the new rate; the label assertion still passes unchanged and only the amount expectations need updating, so a mislabelled tax can ship with the new totals.


* The empty and stocked dialog tests never assert that the lines container and dialog-unavailable message are hidden in a normal available cart, so inverted visibility assignments pass.
Severity: 4/10, Risk: 4/10
This misses *Rejects a wrong implementation*. In `src/cart.test.ts`, "checkout requirement 4: opens an empty cart with zero totals and disabled Pay now" asserts the empty message shown, zero totals, Pay now disabled and Close hidden, and "checkout requirements 1 to 3: lists selections in page order with labels, totals and icon count" asserts the line rows returned by `dialogLines()`, the totals, Pay now enabled and the empty message hidden, but neither asserts the `.cart-lines` container or `.cart-dialog-unavailable` hidden state even though `renderCartDialog()` in `src/cart-dialog.ts` sets `lines.hidden` from whether there are any lines and `dialogUnavailable.hidden` from `cart.unavailable` on every available open. Inverting either assignment passes both tests, because `dialogLines()` queries rows regardless of the container's hidden state and no normal-open assertion checks the unavailable message, while a stocked dialog would hide its selection lines or a normal dialog would show the unavailable message.
A stocked dialog could open with its selection lines hidden or with the cart-unavailable message showing while the totals and Pay now look normal, and the suite would stay green.
