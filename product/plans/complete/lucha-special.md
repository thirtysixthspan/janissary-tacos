# Feature El Suplex as today's lucha libre special
**Complexity: 4/10** — ~96 added lines, seven requirements and three automated scenarios (p=4.86)

## Goal

Give visitors a playful introduction to a featured taco before they browse the regular menu.

## Requirements

1. Place Today's Special between the banner and menu ("above the menu").
2. Name and describe a wrestler-themed taco ("special lucha libre wrestler themed taco").
3. Show a photo of the special ("image of the taco").
4. Show a delighted masked wrestler holding a taco ("looks excited to eat a taco").
5. Animate the character and respect reduced motion ("animated wrestler character").
6. Show a Spanish slang compliment in a speech bubble ("Spanish slang expression inside a speach bubble").
7. Keep both images and text legible on narrow screens ("section above the menu").

## Design decisions

- Name the smoked brisket taco El Suplex and pair red salsa, white queso fresco and green salsa with a toasted corn tortilla. See assumption 1.
- Use a separate original cartoon luchador with a brief celebratory bounce. See assumption 1.
- Use live Spanish text for the bubble so it wraps and screen readers can pronounce it. See assumption 1.
- Use the existing palette and responsive breakpoint. See assumption 2.

## Preserved behavior

1. Keep the three menu categories in order. The test "groups the menu into tacos, drinks and desserts in order" guards against accidental menu changes.
2. Preserve all ten taco prices. The test "lists each taco with its individual price below the banner" guards against losing items.
3. Preserve the address and directions. The test "gives the park address and directions to the park coordinates" catches a changed destination.

## Assumptions

1. The backlog at product/backlog/issues.md:5 "lucha libre" leaves the recipe, name and exact phrase open.
2. The menu layout in src/style.css:104 "grid-template-columns" already adapts to narrow screens.

## Existing functionality

1. Insert the special before src/main.ts:37 "main" and keep the category list intact.
2. Follow the photo pattern in src/main.ts:14 "item.image" and reuse the page heading style at src/style.css:80 "h2".

## Implementation steps

Generate and save public/suplex.webp and public/luchador.webp. Run $janissary/scripts/run.mjs check-diff.

Insert the section in src/main.ts, update the adjacent menu selector in src/main.test.ts and add responsive styling in src/special.css. Run $janissary/scripts/run.mjs check-diff.

Add tests in src/main.test.ts for the special and its artwork. Run $janissary/scripts/run.mjs check-diff.

Update product/specs/starter-application.md and product/specs/taco-menu.md, promote the plan and remove the resolved entry. Run $janissary/scripts/run.mjs check-diff.

## UI design

1. Show the taco photo, heading and description alongside the character and bubble on a warm gold panel. Stack on mobile. The speech bubble reads “¡Está de rechupete!” and stays still as the wrestler bounces. The motion ends after a few seconds and skips entirely for reduced motion. Both images have descriptions.

## Tests

In src/main.test.ts verify placement, name and ingredients (1, 2), image paths and alternatives (3, 4), and the Spanish bubble (6). Check animation and responsive layout in the browser (5, 7).

## Out of scope

Scheduling, ordering and pricing.

## Verification

Run $janissary/scripts/run.mjs check-diff. Open the page at 360 and 1280 pixels in Janissary's browser. Check the artwork, speech bubble and placement before Tacos. Compare normal and reduced motion. Missing assets, clipping, horizontal overflow, or motion under reduced motion fail the check.
