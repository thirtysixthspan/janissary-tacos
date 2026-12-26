# Create a ten-taco menu list with product photos
**Complexity: 2/10** — ~52 added lines, three requirements and three test scenarios (p=3.94)

## Goal

Give the menu page a ready-to-use list of tacos with a matching product shot for each filling.

## Requirements

1. Provide exactly ten distinct, named tacos ("10 different tacos").
2. Pair each taco with its own product shot ("images for each type of taco").
3. Supply browser-ready images and descriptive alternative text for the menu ("used on a website menu").

## Design decisions

- Export the list from a TypeScript module with a name, image URL and alt text for each taco. See assumption 1.
- Use square WebP files under the public taco directory for stable URLs. See assumption 1.
- Choose a mix of meat, seafood, vegetable and breakfast fillings and photograph each in the same setting. See assumption 2.

## Preserved behavior

1. The starter page must still load and respond to a counter click. The test "renders the starter page with a working counter" catches a broken entry point or counter.

## Assumptions

1. The project uses Vite for serving assets, per package.json:6 "dev".
2. The issue leaves the selection open at product/backlog/issues.md:5 "10 different tacos".

## Existing functionality

1. Reuse Vite's public asset serving as used by src/main.ts:25 "icons.svg".
2. Use the Vitest setup in vitest.config.ts:6 "include".

## Implementation steps

Generate separate square product shots for Al Pastor, Carne Asada, Carnitas, Birria, Pollo Asado, Baja Fish, Chipotle Shrimp, Mushroom & Poblano, Potato & Egg, Black Bean & Sweet Potato. Save the WebP files to public/tacos and export the matching tacos list from src/tacos.ts. Run $janissary/scripts/run.mjs check-diff.

Add the tests in src/tacos.test.ts and document the selection in product/specs/taco-menu.md. Run $janissary/scripts/run.mjs check-diff.

## Tests

In src/tacos.test.ts, check for ten distinct nonempty names (1), ten unique image URLs resolving to public WebP files (2, 3), and descriptive alt text for each shot (3).

## Out of scope

The hero banner, menu page layout and pricing belong to separate backlog items.

## Verification

Run $janissary/scripts/run.mjs check-diff. Inspect each WebP against its name and alt text. Expect one complete taco with the specified filling in each square frame. A missing, repeated, cropped or mismatched shot fails the check.
