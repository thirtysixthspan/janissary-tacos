# Add a lucha libre taco to Today’s Special
**Complexity: 3/10** — About 100 added lines, one existing production file and six requirements (p=4.78).

## Goal

Give visitors a featured taco to discover before they browse the regular menu.

## Requirements

1. Place “a today's special section above the menu” between the banner and Tacos.
2. For “a special lucha libre wrestler themed taco”, offer El Luchador with a $5.50 sample price and ingredients.
3. For “an image of the taco”, show a local photo with ingredient alt text.
4. For “an image of a lucha libre animated wrestler character who looks excited to eat a taco”, show a masked cartoon wrestler reaching for a bite.
5. For “Spanish slang expression inside a speach bubble”, show “¡Qué chido está este taco!” in a speech bubble marked as Spanish.
6. Keep the offer readable on narrow screens as required by the menu layout in product/specs/taco-menu.md.

## Design decisions

- Reuse the item template for El Luchador, following assumption 1.
- Pair the photo with a cartoon in the truck’s colors. Give the wrestler a subtle animated bounce when motion is allowed.
- Use live text for the speech bubble so the Spanish line remains legible at different sizes.

## Preserved behavior

1. Keep the ten regular tacos and their prices intact. “lists each taco with its individual price below the banner” guards against adding the special to the regular list.
2. Keep Tacos, Drinks and Desserts in order. “groups the menu into tacos, drinks and desserts in order” guards against reordering or losing sections.

## Assumptions

1. The special uses the existing sample pricing convention in src/main.ts:10, “Sample prices per”.
2. The single page in product/specs/starter-application.md:9, “The single page”, supports a fixed featured item.

## Existing functionality

1. Reuse the item markup in src/main.ts:12, “items.map”, for the special.
2. Match the responsive menu in src/style.css:97, “grid-template-columns”.
3. Adapt the speech bubble tail from src/reviews.css:85, “clip-path”.

## Implementation steps

1. Add the WebP images under public and extract menuItem in src/main.ts. Render the special first in main and style it in src/special.css. Check with $janissary/scripts/run.mjs check-diff.
2. Update src/main.test.ts for the new heading and add the special’s tests. Check with $janissary/scripts/run.mjs check-diff.
3. Update product/specs/starter-application.md and product/specs/taco-menu.md, complete this plan and remove the resolved issue. Check with $janissary/scripts/run.mjs check-diff.

## UI design

1. Today’s Special uses the menu heading and a two-column layout with the taco on the left and the speaking wrestler on the right. Stack the columns at 740 pixels and below. Use descriptive image alternatives and keep the wrestler still for reduced motion. The section has no controls.

## Tests

In src/main.test.ts, check placement and regular menu order, the special’s price and photo, and the wrestler’s image and Spanish line. Verify both local assets resolve.

## Out of scope

Daily scheduling and ordering.

## Verification

Run $janissary/scripts/run.mjs check-diff. Load the page at 1126 and 390 pixels wide. Check the special appears before Tacos, both images load, and the speech bubble fits without clipping or horizontal scrolling. Enable reduced motion and confirm the wrestler stays still.
