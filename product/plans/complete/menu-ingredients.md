# Show ingredients on each taco menu item
**Complexity: 2/10** — ~9 added lines across two production files and two requirements (p=3.58)

## Goal

Let visitors compare fillings and toppings before choosing a taco.

## Requirements

1. Show the ingredients of each of the ten tacos in its menu row ("Update the menu items to show a list of ingredients").
2. Keep the entire list readable on narrow and wide screens ("show a list of ingredients").

## Design decisions

- Display the existing ingredient descriptions as inline lists below the price. See assumption 1.
- Use the menu's secondary text color and allow the lines to wrap. See assumption 2.

## Preserved behavior

1. Names and prices must stay paired in the same order. The test "lists each taco with its individual price below the banner" catches a missing or displaced price.
2. Each photo must keep its ingredient description. The test "pairs each taco with its own photo and ingredient description" catches a missing or mismatched image or alternative text.

## Assumptions

1. The photo descriptions already list the fillings and toppings, as in src/tacos.ts:6 "Adobo pork with pineapple, diced onion and cilantro".
2. The menu uses a responsive grid in src/style.css:99 "max-width: 740px".

## Existing functionality

1. Use the catalog description already available in src/main.ts:20 "taco.alt" in the corresponding row.
2. Reuse the secondary text color in src/style.css:87 "#74553e".

## Implementation steps

Add the ingredient text to each row in src/main.ts and style it in src/style.css. Al Pastor should show adobo pork, pineapple, diced onion and cilantro below $4.00. Run $janissary/scripts/run.mjs check-diff.

Add the visible ingredient check in src/main.test.ts. Run $janissary/scripts/run.mjs check-diff.

Update product/specs/taco-menu.md, complete the plan and remove the resolved entry in product/backlog/issues.md. Run $janissary/scripts/run.mjs check-diff.

## UI design

1. Keep the photo on the left and the name, price and ingredients on the right. The ingredient text wraps within the row in both layouts. It is visible immediately and requires no interaction.

## Tests

In src/main.test.ts, check that all ten rows show their own filling and topping list as visible text (1). Check the wrapping in the browser (2).

## Out of scope

Recipe quantities, allergen claims and changes to the selection or pricing.

## Verification

Run $janissary/scripts/run.mjs check-diff. Inspect the menu in Janissary's browser at 360 and 1280 pixels. Expect ten ingredient lists below the prices, including the full Black Bean & Sweet Potato description. Missing, mismatched, overlapping or clipped text fails the check.
