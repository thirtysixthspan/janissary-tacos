# Add drinks and desserts to the taco menu
**Complexity: 4/10** — ~68 added lines across two existing production files and six requirements (p=4.96)

## Goal

Let visitors browse local favorites alongside JT's tacos and see what each serving looks like.

## Requirements

1. Group items under Tacos, Drinks and Desserts in that order ("section the menu into tacos, drinks and deserts").
2. Show four drinks including agua fresca ("aqua fresca" and "4 of each").
3. Show four desserts including churros ("churros" and "4 of each").
4. Pair each new item with a distinct photo ("with pictures").
5. Show a description of each new item ("and descriptions").
6. Keep the sections readable at phone and desktop widths ("section the menu").

## Design decisions

- Choose watermelon agua fresca, horchata, hibiscus tea and Mexican limeade, plus churros, flan, tres leches cake and a mango paleta. See assumption 1.
- Use one square WebP per item and the existing menu card layout with sample prices. See assumption 2.
- Use the shared catalog fields to show the descriptions in the menu and as photo alternatives. See assumption 2.

## Preserved behavior

1. Keep the ten tacos and their prices in order. The test "lists each taco with its individual price below the banner" catches a lost or displaced entry.
2. Keep the taco descriptions below their prices. The test "shows the filling and toppings below each taco price" catches a missing description.
3. Keep the photo and description pairings. The test "pairs each taco with its own photo and ingredient description" catches a mismatched photo.

## Assumptions

1. The request at product/backlog/issues.md:5 "austin favorites" leaves the remaining selections open.
2. The menu uses sample pricing per serving, as shown by src/main.ts:17 "Sample prices per taco".

## Existing functionality

1. Reuse the catalog format from src/tacos.ts:3 "Al Pastor" in the two new groups.
2. Reuse the grid at src/style.css:92 "ul" for each category.

## Implementation steps

Create eight product shots under public/drinks and public/desserts. Run $janissary/scripts/run.mjs check-diff.

Add the two catalogs to src/refreshments.ts and reuse the menu markup in src/main.ts for each group. In src/style.css, space the headings and keep the existing responsive grid. Scope the existing assertions in src/main.test.ts to the taco section. Run $janissary/scripts/run.mjs check-diff.

Add new menu assertions to src/main.test.ts. Run $janissary/scripts/run.mjs check-diff.

Update product/specs/taco-menu.md, complete the plan and remove the resolved entry from product/backlog/issues.md. Run $janissary/scripts/run.mjs check-diff.

## UI design

1. Place Drinks and Desserts below Tacos and above About. Each section has a heading, sample price note and two-column grid that becomes a single column on narrow screens. Each card shows the photo beside the name, price and description. The text remains readable if a photo fails.

## Tests

In src/main.test.ts check the section order (1), four names and descriptions per category (2, 3, 5) and distinct matching photo URLs, alternative text and public files (4). Check the layout manually (6).

## Out of scope

Ordering and confirmation of actual prices.

## Verification

Run $janissary/scripts/run.mjs check-diff. Open the menu in Janissary's browser at 360 and 1280 pixels. Scroll through all three headings and check each image and description against the item name. Missing or repeated photos, clipped text and horizontal overflow fail the check.
