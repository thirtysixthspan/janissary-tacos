# Add a persistent checkout cart to JT’s menu
**Complexity: 7/10** — ~250 added lines, 26 requirements and 24 test scenarios (p=6.94)

## Goal

Let visitors choose quantities across the menu, review the cost of their selections and return to shopping with their cart intact.

## Requirements

1. “Allow the user to select a quantity on each menu item.”
2. “Add a checkout cart icon hovering at the top right of the page docked to the screen edge”
3. Selecting the icon “shows a checkout cart modal dialog listing the items selected”.
4. Show “their price” in the cart.
5. Show “tax” in the cart.
6. Show the “total” in the cart.
7. “include a cancel and pay now button.”
8. “escape causes the modal to disappear so more items can be added.”
9. “Store shopping cart data in local storage.”
10. Pay now is “nothing for now”. In a nonempty cart the button is enabled and activation leaves the dialog and selections intact.
11. Include all 18 regular items and El Suplex. “all of them. give the suplex a bigger price than the others”
12. Show El Suplex at $7.50 per taco. “7.50”
13. “Changing the quantity updates the cart immediately. Zero removes the item.”
14. “0–10 per item, stopping at either limit.”
15. Cancel must “Close and clear the cart.” Reset every quantity and clear saved selections. Escape closes with selections intact.
16. “Show ‘Your cart is empty.’ with zero totals, Cancel and disabled Pay now.”
17. “Name, quantity and line total, then subtotal, tax and total.”
18. “Apply a fixed sample rate of 8.25% to the subtotal, rounding once to the nearest cent with half cents rounded up.” Add that tax to the subtotal.
19. “Restore valid quantities at current prices, skip invalid or unknown items and start empty for unreadable data.”
20. On storage access, read or write failure, “Disable ordering controls and show ‘Cart unavailable. Please call ahead to order.’”
21. “Keep the last successfully saved quantities” on a failed change or clear.
22. “Each tab keeps its own view until reload. The last save wins.”
23. Use “Checkout cart”, “Subtotal”, “Sample tax (8.25%)”, “Total”, “Cancel”, “Pay now”.
24. “Show a count on the cart icon”
25. “Total units, including duplicates, with zero visible when empty.”
26. Verify all three sample price labels and that a cart change never resets the current review. Add these checks in src/cart.test.ts for the selected safeguards “Menu section order and sample price labels” and “Reviews carousel navigation and position”.

## Design decisions

- Use a native modal dialog opened with showModal for background isolation, focus and Escape. [W3C](https://www.w3.org/WAI/WCAG22/Techniques/html/H102) [MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog) [web.dev](https://web.dev/learn/html/dialog/)
- Guard localStorage access, reads and writes so storage errors cannot interrupt page startup. [HTML](https://html.spec.whatwg.org/multipage/webstorage.html) [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage) [Storage usage](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API/Using_the_Web_Storage_API) [Quotas](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria) [Failure handling](https://mmazzarolo.com/blog/2022-06-25-local-storage-status/)
- Convert the fixed USD prices to integer cents for arithmetic and round fractional cents according to the checkout rule. [Modern Treasury](https://www.moderntreasury.com/journal/floats-dont-work-for-storing-cents) [currency.js](https://currency.js.org/) [Currency arithmetic](https://stackoverflow.com/questions/2876536/precise-financial-calculation-in-javascript-what-are-the-gotchas) [Safe integers](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger)
- Keep src/cart.ts as the headless cart core only — createCart, the Cart/CartSummary/CartLine/CartStorage/CartCatalogEntry types, maxQuantity and taxRateBasisPoints, with no imports, no DOM wiring and no stylesheet import. Page wiring lives in src/cart-setup.ts (setupCart, which imports ./cart.css, the core and the controls, and delegates dialog setup), stepper DOM helpers live in src/cart-controls.ts (importing Cart and maxQuantity one-way from ./cart.js), and the cart markup and dialog setup live in src/cart-dialog.ts (cartSection and setupCartDialog). src/main.ts imports setupCart from ./cart-setup.js and cartSection from ./cart-dialog.js; no setupCart export or forwarding re-export remains in src/cart.ts, so the import graph is acyclic.
- Use stable item IDs and store quantities only in one localStorage record. Look up current prices on load.
- Define the special alongside the taco catalog in src/tacos.ts and reuse it in src/main.ts.
- Build the cart catalog deduplicated by id: the first entry for an id supplies its name, price and position, and later duplicates are ignored, so one stored quantity produces one summary line counted once. A first entry whose price cannot be read is excluded from the catalog and from known ids, is never loaded or counted, and marks the cart unavailable for the life of the instance (hasUnreadablePrice, combined with the storage flag in the unavailable getter), even for a fresh cart with an absent or clean stored record; a later readable duplicate does not rescue it, a later unreadable duplicate does not exclude an earlier readable entry, and a successful save of readable entries does not clear that state. A readable $0.00 price remains a readable zero.
- Saving is wholesale and complete-replacement: a candidate that is not a plain record (including null, a string or a number from an untyped caller), or that contains an unknown id or a fractional, negative, oversized or non-numeric quantity — including when a valid entry comes first — returns false with no storage write, no quantity change and no unavailable marking. Invalid load entries are instead skipped individually. A storage write failure is distinct: it returns false, marks the cart unavailable and retains the last successfully saved quantities and summary; a later successful save clears a storage failure.
- The Cart interface declares quantities and unavailable readonly, backed by getters with no setters: quantities returns a fresh copy on each read (writing into that snapshot cannot mutate the instance), unavailable is derived from storage and unreadable-price state, and quantities change only through save.
- Share single definitions instead of duplicating literals: maxQuantity (10) is exported from src/cart.ts and used by src/cart-controls.ts for the disabled-at-limit state and the step guard, while src/cart.test.ts pins the limit with literals 10 and 11 and does not import maxQuantity; taxRateBasisPoints (825) is exported from src/cart.ts, used by summary for the tax calculation and imported by src/cart-dialog.ts to format the Sample tax label, with no tax-rate literal left in src/cart-dialog.ts (tests and spec keep the literal “Sample tax (8.25%)” as the pin); cartUnavailableMessage is exported from src/cart-controls.ts and used both by ensureCartUnavailableMessage for the single page message and by cartSection for the dialog message, whose element keeps only the distinct cart-dialog-unavailable class, with the five shared declarations in one grouped .cart-unavailable, .cart-dialog-unavailable rule in src/cart.css.
- When a successful quantity step disables the activated stepper button at a limit, focus moves to its enabled sibling button in the same control, so keyboard focus is not dropped to the body; restoring quantities on load never moves focus.

## Preserved behavior

1. Keep Tacos, Drinks and Desserts in that order. Cart markup must never add a fourth menu section or reorder the three. See “groups the menu into tacos, drinks and desserts in order” in src/main.test.ts.
2. Keep the individual taco prices visible. Quantity changes must never replace a unit price with a line total. See “lists each taco with its individual price below the banner” in src/main.test.ts.
3. Keep individual drink and dessert photos and descriptions. Controls must never displace either. See “pairs each drink and dessert with its own local photo and description” in src/main.test.ts.
4. Keep the sample taco price label. Never drop the serving unit. See “identifies the sample prices and replaces the starter page content” in src/main.test.ts.
5. Keep taco photos and ingredient descriptions paired. Never swap a photo or its description. See “pairs each taco with its own photo and ingredient description” in src/main.test.ts.
6. Keep El Suplex between banner and menu. Never move it into the regular grid. See “features El Suplex between the banner and menu” in src/main.test.ts.
7. Keep the special photo and wrestler with descriptive alternatives. Never replace either image with a control. See “shows the special taco and the masked wrestler with descriptive alternatives” in src/main.test.ts.
8. Keep About after the menu with its truck and map. Never displace the section. See “shows the truck and location map in About after the menu” in src/main.test.ts.
9. Keep the park address and directions. Never change the destination. See “gives the park address and directions to the park coordinates” in src/main.test.ts.
10. Keep review navigation wrapping and announcing position. Never lose the first visible review position on wraparound. See “wraps in both directions and announces the first visible review position” in src/main.test.ts.
11. Keep ten distinct regular tacos. Never append the special to the regular array. See “lists ten distinct named tacos” in src/tacos.test.ts.

## Assumptions

1. src/main.ts menuSection labels the prices “Sample prices per” serving.
2. src/main.ts shows “El Suplex” separately, rendering special.name and “${special.price} per taco” from src/tacos.ts.
3. src/main.ts labels “Sample payment methods”.
4. src/main.ts says “Check with JT's before ordering.”

## Existing functionality

1. Extend src/main.ts “menuSection” (with the quantityControl renderer) shared by the three sections, and reuse quantityControl in the special section.
2. Reuse the “price” values in src/tacos.ts and src/refreshments.ts for the cart, with the literal stable id beside each entry’s name, price, image and alt.
3. Follow the page setup in src/main.ts “setupReviews” for interactive controls: setupCart in src/cart-setup.ts is called once immediately after it with the #app root and special, tacos, drinks and desserts.
4. Use the live position pattern from src/reviews.ts “position” for quantity updates.
5. Reuse the native buttons at src/reviews.ts “Previous review” and the focus style at src/reviews.css “focus-visible” for the stepper.
6. Use native JSON parsing and serialization for the saved record and browser dialog handling for Escape and background isolation. The page starts in index.html “/src/main.ts”; cartSection from src/cart-dialog.ts is appended after reviewsSection in src/main.ts.

## Implementation steps

1. Add stable unique literal IDs in src/tacos.ts and src/refreshments.ts — tacos al-pastor, carne-asada, carnitas, birria, pollo-asado, baja-fish, chipotle-shrimp, mushroom-poblano, potato-egg, black-bean-sweet-potato; drinks watermelon-agua-fresca, horchata, hibiscus-tea, mexican-limeade; desserts churros, caramel-flan, tres-leches-cake, mango-paleta — unique across all 19 cart items. Export El Suplex separately as special (only id el-suplex, name and price $7.50, not appended to tacos) from src/tacos.ts and render its name and “$7.50 per taco” from special in src/main.ts after the heading and before the description, with no El Suplex or $7.50 page-only literals there. Update product/specs/taco-menu.md Prices for the special price. Pin the IDs, special separation/price and “$7.50 per taco” in src/tacos.test.ts and src/main.test.ts. Build and check with $janissary/scripts/run.mjs check-diff.
2. In the headless src/cart.ts use the catalog items directly for ID, name and price, deduplicated by id keeping the first entry, with unreadable first-entry prices excluded and marking the instance unavailable. Read one JSON quantity record from localStorage under jts-cart (only getItem/setItem are called; never delete the key). On load accept only kept known IDs with whole quantities from 1 through 10, skipping invalid entries individually; treat absent, malformed or non-object data as empty and still available, and treat a storage access/read failure as empty and unavailable. Save a complete replacement before updating the view: reject a non-plain-record candidate and any candidate with an unknown id or invalid quantity wholesale (including a valid entry before an invalid one) with no write and no unavailable marking, remove zero-quantity entries, and write an empty record for Cancel; a write failure marks unavailable and keeps the last successfully saved quantities. Expose readonly quantities (a copy) and unavailable (storage flag combined with unreadable-price state), and export maxQuantity (10) and taxRateBasisPoints (825). Walk the kept catalog in page order to derive lines, count and totals together in integer cents, with tax rounded once half-up on the subtotal from taxRateBasisPoints; an empty/absent cart derives the zero summary, pinned by the absent-record row of the load-validation test in src/cart.test.ts (no separate duplicate empty-cart test remains). Cover these rules in src/cart.test.ts, pinning the maximum with literals 10 and 11 rather than importing maxQuantity. Build and check with $janissary/scripts/run.mjs check-diff.
3. Use one quantityControl renderer for menuSection and the special in src/main.ts (data-item-id wrapper with native decrease button, polite atomic count starting at 0, native increase button, below each description). Append cartSection from src/cart-dialog.ts after reviewsSection to preserve existing sibling selectors. Call setupCart from ./cart-setup.js once with the page root and all four catalog groups after setupReviews: src/cart-setup.ts creates one cart over [special, ...tacos, ...drinks, ...desserts], restores steppers through src/cart-controls.ts, delegates dialog setup to src/cart-dialog.ts, attaches stepper handlers only when available, and otherwise disables all steppers and shows the single call-ahead message without moving focus. The controls import maxQuantity from the core, save before updating the view, move focus to the enabled sibling when a step disables the activated button at a limit, and on a failed save disable every stepper and focus the single page message (the shared cartUnavailableMessage, first inside main, tabindex=-1); the icon updater runs after successful saves and after that failure path. In the dialog, renderCartDialog sets lines.hidden from whether there are any lines and dialogUnavailable.hidden from cart.unavailable on every available open, the tax label is formatted from taxRateBasisPoints, and updateCartIcon sets the visible total count (zero visible) and the accessible name “Checkout cart, 1 item” for exactly one item and “Checkout cart, [count] items” otherwise, hiding the button while unavailable; Cancel clears through save({}), Pay now is inert, Escape preserves selections, and a failed Cancel keeps the dialog open with the distinct-class dialog message and Close focused, dismissal returning focus to the single page message. Scope styles in src/cart.css (shared grouped unavailable-message rule) and update product/specs/taco-menu.md Quantities, Checkout and Cart summary sections. Exercise the page and dialog in src/cart.test.ts. Build and check with $janissary/scripts/run.mjs check-diff.

## UI design

1. Use native Tab order, with Enter and Space activating enabled buttons. Skip disabled buttons. The menu uses a photo and a text column with name, price and ingredients in src/main.ts:14–19. The grid in src/style.css:104 “max-width: 740px” switches to one column at 740px.
2. The cart icon sits at the top right screen edge and opens a modal with Cancel and Pay now. Escape dismisses it.
3. Use minus and plus buttons around the count below each description, matching the review controls.
4. Disable minus at zero and plus at ten. Keep the count visible. A successful step that disables the activated button at a limit leaves focus on the enabled sibling button of the same control.
5. Use the 48px circular review buttons and focus outlines from src/reviews.css:33 “button”, with a red cart button and gold count.
6. Keep the cart fixed at the top-right safe-area edge. Reserve space so it never obscures menu controls.
7. Center a cream panel with a scrollable item list and visible totals and buttons. Wrap long names.
8. Focus the heading on open, then Cancel and Pay now in tab order. Return to the cart icon on normal close. Escape dismisses, outside clicks do nothing.
9. Use “Decrease [item] quantity”, “Increase [item] quantity” and “Checkout cart, 1 item” when exactly one item is selected and “Checkout cart, [count] items” otherwise (including the visible zero), with polite quantity updates.
10. Hide the fixed cart button while unavailable and show the single page message (first inside main); inside an open dialog show the same wording from the shared cartUnavailableMessage in the distinct cart-dialog-unavailable element, with the five shared declarations in one grouped CSS rule. Keep dismissal available. On a normal available open the dialog lines container is shown only for a stocked cart and the dialog-unavailable message is hidden.
11. Keep the last successfully saved quantities, disable ordering and allow dismissal. On failed Cancel keep the dialog open with the error and focus Close. “Show a Close button and allow Escape. Return focus to the call-ahead message.”

## Tests

Use src/cart.test.ts with the jsdom page setup from src/main.test.ts “beforeEach”. Reset modules, storage and dialog stubs between cases; the jsdom dialog stub records showModal/close for listing and focus-code assertions, while native showModal, Tab order, trusted Escape, outside click and focus return are verified in a real browser. Pin spec literals (10, 11, “Sample tax (8.25%)”, the call-ahead sentence) in the tests rather than importing production constants for them.

1. For 1, 11–14 and 24–26, exercise every item, repeated increments, both limits pinned with literals 10 and 11, removal at zero, accessible names and total units, including focus moving to the enabled sibling at a limit and the singular “Checkout cart, 1 item” name. Check the special price, all serving labels and review position after changing a quantity. Cover the catalog IDs and El Suplex separation/price in src/tacos.test.ts and “$7.50 per taco” in src/main.test.ts.
2. For 2–8, 10, 15–18 and 23, check the empty message, zero amounts and disabled Pay now, with .cart-lines and .cart-dialog-unavailable both hidden on an empty available open. Reopen with repeated selections and check each line, labels and totals, with .cart-lines shown and .cart-dialog-unavailable hidden on a stocked available open. Check that Pay now leaves the cart open, Escape (simulated in jsdom, native in a browser) preserves it and Cancel clears it through reload.
3. For 4–6 and 18, check $10.00 gives $0.83 tax and $10.83 total, two $3.00 items give $0.50 tax on the combined subtotal, and the stocked dialog tax row joins the literal “Sample tax (8.25%)” label with $1.28 (subtotal $15.50, total $16.78), pinning the label derived from taxRateBasisPoints.
4. For 9 and 19–22, reload with saved selections and changed prices. Exercise absent (the single zero-summary pin), malformed and non-object records, unknown IDs, negative, fractional and oversized quantities alongside valid entries, pinning boundaries with literals. Cover wholesale save rejection for unknown/invalid candidates including a valid entry before an invalid one and non-object candidates (null, 42, a string), the readonly Cart contract and quantities snapshot copy, duplicated catalog ids counted once with the first entry’s name/price/position, unreadable prices excluded with the cart unavailable (including a fresh absent/clean-record cart, no rescue by a later readable duplicate, no exclusion by a later unreadable duplicate, and a readable $0.00 price still zero), and the shared unavailable message (identical page/dialog text, exactly one .cart-unavailable, dialog element without that class). Simulate two stale tabs saving in sequence. Force storage access, read, increment and clear failures and assert the call-ahead message, disabled controls, last saved quantities and available dismissal. Verify Close and Escape both return focus to the message after failed Cancel.

## Out of scope

Live payments, order submission, editing inside the dialog, a running subtotal on the icon and a separate clear button.

## Verification

Run $janissary/scripts/run.mjs check-diff. In the running page select two Al Pastor and one El Suplex. Scroll to Drinks and open the fixed cart with Enter. Expect three units, $8.00 and $7.50 lines, $15.50 subtotal, $1.28 sample tax and $16.78 total. Press Escape, check focus returns to the icon, add a drink and reload. All selections must return. Cancel and reload again. A remaining selection indicates failure. At 320px wide fill all 19 lines and scroll to the last. Check for clipped controls, obscured prices, horizontal overflow or inaccessible totals.
