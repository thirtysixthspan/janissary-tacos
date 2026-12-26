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
- Add src/cart.ts for cart state, storage and dialog setup. Keep menu markup in src/main.ts.
- Use stable item IDs and store quantities only in one localStorage record. Look up current prices on load.
- Define the special alongside the taco catalog in src/tacos.ts and reuse it in src/main.ts.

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

1. src/main.ts:11 labels the prices “Sample prices per” serving.
2. src/main.ts:43 shows “El Suplex” separately without a price.
3. src/main.ts:68 labels “Sample payment methods”.
4. src/main.ts:70 says “Check with JT's before ordering.”

## Existing functionality

1. Extend src/main.ts:7 “menuSection” shared by the three sections at lines 54–56.
2. Reuse the “price” values in src/tacos.ts:4 and src/refreshments.ts:4 for the cart.
3. Follow the page setup in src/main.ts:88 “setupReviews” for interactive controls.
4. Use the live position pattern from src/reviews.ts:78 “position” for quantity updates.
5. Reuse the native buttons at src/reviews.ts:79 “Previous review” and the focus style at src/reviews.css:47 “focus-visible” for the stepper.
6. Use native JSON parsing and serialization for the saved record and browser dialog handling for Escape and background isolation. The page starts in index.html:10 “/src/main.ts”.

## Implementation steps

1. Add stable unique IDs in src/tacos.ts and src/refreshments.ts. Export El Suplex separately as special from src/tacos.ts and use its name and price in src/main.ts. Update product/specs/taco-menu.md for the special price. Build and check with $janissary/scripts/run.mjs check-diff.
2. In src/cart.ts use the catalog items directly for ID, name and price. Read one JSON quantity record from localStorage under jts-cart. Accept only known IDs with whole quantities from 1 through 10. Treat absent, malformed or non-object data as empty. Save a complete replacement before updating the view, using an empty record for Cancel. Walk the 19 catalog entries in page order to derive lines, count and totals together. This bounds each pass to 19 entries and 190 units. For a larger catalog, index by ID and visit only selected entries. Cover these rules in src/cart.test.ts. Build and check with $janissary/scripts/run.mjs check-diff.
3. Use one quantity control renderer for menuSection and the special in src/main.ts. Append the cart button and dialog after reviewsSection to preserve existing sibling selectors. Call setupCart from ./cart.js once with the page root and all four catalog groups after setupReviews. Update only cart controls and summary on changes. Scope styles in new src/cart.css and update product/specs/taco-menu.md for checkout. Exercise the page in src/cart.test.ts. Build and check with $janissary/scripts/run.mjs check-diff.

## UI design

1. Use native Tab order, with Enter and Space activating enabled buttons. Skip disabled buttons. The menu uses a photo and a text column with name, price and ingredients in src/main.ts:14–19. The grid in src/style.css:104 “max-width: 740px” switches to one column at 740px.
2. The cart icon sits at the top right screen edge and opens a modal with Cancel and Pay now. Escape dismisses it.
3. Use minus and plus buttons around the count below each description, matching the review controls.
4. Disable minus at zero and plus at ten. Keep the count visible.
5. Use the 48px circular review buttons and focus outlines from src/reviews.css:33 “button”, with a red cart button and gold count.
6. Keep the cart fixed at the top-right safe-area edge. Reserve space so it never obscures menu controls.
7. Center a cream panel with a scrollable item list and visible totals and buttons. Wrap long names.
8. Focus the heading on open, then Cancel and Pay now in tab order. Return to the cart icon on normal close. Escape dismisses, outside clicks do nothing.
9. Use “Decrease [item] quantity”, “Increase [item] quantity” and “Checkout cart, [count] items” with polite quantity updates.
10. Replace the fixed cart button with the message and show it inside an open dialog. Keep dismissal available.
11. Keep the last successfully saved quantities, disable ordering and allow dismissal. On failed Cancel keep the dialog open with the error and focus Close. “Show a Close button and allow Escape. Return focus to the call-ahead message.”

## Tests

Use src/cart.test.ts with the jsdom page setup from src/main.test.ts:4 “beforeEach”. Reset modules, storage and dialog stubs between cases. Verify native focus and Escape in a browser.

1. For 1, 11–14 and 24–26, exercise every item, repeated increments, both limits, removal at zero, accessible names and total units. Check the special price, all serving labels and review position after changing a quantity.
2. For 2–8, 10, 15–18 and 23, check the empty message, zero amounts and disabled Pay now. Reopen with repeated selections and check each line, labels and totals. Check that Pay now leaves the cart open, Escape preserves it and Cancel clears it through reload.
3. For 4–6 and 18, check $10.00 gives $0.83 tax and $10.83 total. Check two $3.00 items give $0.50 tax on the combined subtotal.
4. For 9 and 19–22, reload with saved selections and changed prices. Exercise absent and malformed records, unknown IDs, negative, fractional and oversized quantities alongside valid entries. Simulate two stale tabs saving in sequence. Force storage access, read, increment and clear failures and assert the call-ahead message, disabled controls, last saved quantities and available dismissal. Verify Close and Escape both return focus to the message after failed Cancel.

## Out of scope

Live payments, order submission, editing inside the dialog, a running subtotal on the icon and a separate clear button.

## Verification

Run $janissary/scripts/run.mjs check-diff. In the running page select two Al Pastor and one El Suplex. Scroll to Drinks and open the fixed cart with Enter. Expect three units, $8.00 and $7.50 lines, $15.50 subtotal, $1.28 sample tax and $16.78 total. Press Escape, check focus returns to the icon, add a drink and reload. All selections must return. Cancel and reload again. A remaining selection indicates failure. At 320px wide fill all 19 lines and scroll to the last. Check for clipped controls, obscured prices, horizontal overflow or inaccessible totals.
