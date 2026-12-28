# Feature El Luchador above the taco menu
**Complexity: 4/10** — Approximately 110 added lines, six requirements and four test scenarios (p=4.88).
## Goal

Give visitors a reason to try today's featured taco with a photo and a masked wrestler's enthusiastic endorsement.

## Requirements

1. Place Today's Special before Tacos as requested by “above the menu”.
2. Feature El Luchador with a sample price and ingredients for the “special lucha libre wrestler themed taco”.
3. Show a separate food photo for “an image of the taco”.
4. Show a cartoon luchador eager to take a bite for “an image of a lucha libre animated wrestler character who looks excited to eat a taco”.
5. Display “¡Me late este taco!” in a speech bubble for “he likes the taco in Spanish slang expression”.
6. Keep the feature readable at phone widths and convey the images and Spanish speech to screen readers.

## Design decisions

- Use the existing sample price convention from assumption 1 for a $5.50 steak taco with roasted poblano, queso fresco and salsa roja.
- Pair a square photo with a comic illustration and a selectable Spanish line in a cream speech bubble.
- Use a separate stylesheet to keep the existing styles within the line limit.

## Preserved behavior

1. The ten regular tacos retain their prices and order. The special must never replace a regular taco. See “lists each taco with its individual price below the banner”.
2. The regular categories retain their order. Drinks must never precede Tacos. See “groups the menu into tacos, drinks and desserts in order”.

## Assumptions

1. The special uses a sample price as in src/main.ts:10 “Sample prices per”.
2. The special is separate from the ten regular items in src/tacos.ts:1 “export const tacos”.

## Existing functionality

1. Insert the feature before the first “menuSection” in src/main.ts:38.
2. Match the mobile breakpoint in src/style.css:103 “max-width: 740px”.

## Implementation steps

1. Add the two local images under public/special and check with `$janissary/scripts/run.mjs check-diff`.
2. Add the static section to src/main.ts and style it in src/special.css. Adjust the heading assertions in src/main.test.ts in the same step so the new first heading is Today's Special. Run `$janissary/scripts/run.mjs check-diff`.
3. Add the feature tests in src/main.test.ts and run `$janissary/scripts/run.mjs check-diff`.
4. Update the page and menu specs and run `$janissary/scripts/run.mjs check-diff`.

## UI design

1. Place a golden panel between the banner and the regular menu. Show the photo, name, price, ingredients and wrestler side by side on wide screens. Stack the content on phones. Give both images alternatives and mark the speech as Spanish. The panel has no controls or loading states.

## Tests

- In src/main.test.ts check the heading order and featured taco details for requirements 1–2.
- Check the two local assets and their alternatives for requirements 3–4 and 6.
- Check the Spanish speech and language for requirements 5–6.

## Out of scope

Automatic rotation and ordering.

## Verification

Run `$janissary/scripts/run.mjs check-diff` or the project's lint, typecheck and test scripts when the diff runner is unavailable. Open the page with `npm run dev` at desktop and phone sizes. Verify both images appear above Tacos and the speech fits without clipping or horizontal scrolling.
